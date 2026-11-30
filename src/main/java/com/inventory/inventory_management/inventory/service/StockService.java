package com.inventory.inventory_management.inventory.service;

import com.inventory.inventory_management.common.BusinessException;
import com.inventory.inventory_management.common.NotFoundException;
import com.inventory.inventory_management.inventory.dto.MovementDto;
import com.inventory.inventory_management.inventory.dto.StockDto;
import com.inventory.inventory_management.inventory.entity.MovementType;
import com.inventory.inventory_management.inventory.entity.Stock;
import com.inventory.inventory_management.inventory.entity.StockMovement;
import com.inventory.inventory_management.inventory.repository.StockMovementRepository;
import com.inventory.inventory_management.inventory.repository.StockRepository;
import com.inventory.inventory_management.product.entity.Product;
import com.inventory.inventory_management.product.repository.ProductRepository;
import com.inventory.inventory_management.user.entity.User;
import com.inventory.inventory_management.user.repository.UserRepository;
import com.inventory.inventory_management.warehouse.entity.Bin;
import com.inventory.inventory_management.warehouse.repository.BinRepository;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The ONLY class that changes the stock table. Every change also writes a StockMovement,
 * and every change locks the stock row first so two requests can't overwrite each other.
 * The write methods use plain @Transactional, so when another service (purchase orders,
 * picking...) calls them they join that service's transaction: all or nothing.
 */
@Service
public class StockService {

    public static final String PICK_TASK = "PICK_TASK";

    private final StockRepository stockRepo;
    private final StockMovementRepository movementRepo;
    private final ProductRepository productRepo;
    private final BinRepository binRepo;
    private final UserRepository userRepo;

    public StockService(StockRepository stockRepo, StockMovementRepository movementRepo,
                        ProductRepository productRepo, BinRepository binRepo, UserRepository userRepo) {
        this.stockRepo = stockRepo;
        this.movementRepo = movementRepo;
        this.productRepo = productRepo;
        this.binRepo = binRepo;
        this.userRepo = userRepo;
    }

    /** One slice of a reservation: this many units are set aside in this bin. */
    public record Allocation(Bin bin, BigDecimal quantity) {
    }

    // ------------------------------------------------------------------ reading

    @Transactional(readOnly = true)
    public List<StockDto> findAll(Long productId) {
        List<Stock> rows = productId == null ? stockRepo.findAll() : stockRepo.findByProductId(productId);
        return rows.stream().map(this::stockDto).toList();
    }

    @Transactional(readOnly = true)
    public List<MovementDto> movements(Long productId) {
        List<StockMovement> rows = productId == null
                ? movementRepo.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                : movementRepo.findByProductIdOrderByCreatedAtDesc(productId);
        return rows.stream().map(this::movementDto).toList();
    }

    // ------------------------------------------------------------------ writing

    /** Goods arrive in a bin (called by the purchase order receiving step). */
    @Transactional
    public void receive(Long productId, Long binId, BigDecimal qty, String refType, Long refId, Long userId) {
        requirePositive(qty);
        Stock s = lockOrCreate(productId, binId);
        s.setOnHand(s.getOnHand().add(qty));
        stockRepo.save(s);
        record(s, MovementType.RECEIPT, qty, refType, refId, userId);
    }

    /**
     * Sets qty aside for an order. Takes from the oldest rows first and may spread over
     * several bins. Throws (and so changes nothing) if there isn't enough free stock.
     */
    @Transactional
    public List<Allocation> reserve(Long productId, BigDecimal qty) {
        requirePositive(qty);
        List<Allocation> result = new ArrayList<>();
        BigDecimal left = qty;
        for (Stock s : stockRepo.lockAvailableByProduct(productId)) {
            BigDecimal free = s.getOnHand().subtract(s.getReserved());
            BigDecimal take = free.min(left);
            s.setReserved(s.getReserved().add(take));
            result.add(new Allocation(s.getBin(), take));
            left = left.subtract(take);
            if (left.signum() == 0) {
                break;
            }
        }
        if (left.signum() > 0) {
            throw new BusinessException("Not enough stock for product " + productId
                    + ": need " + qty.stripTrailingZeros().toPlainString()
                    + ", only " + qty.subtract(left).stripTrailingZeros().toPlainString() + " available");
        }
        return result;
    }

    /** Gives back a reservation (for example, the order was cancelled). */
    @Transactional
    public void release(Long productId, Long binId, BigDecimal qty) {
        requirePositive(qty);
        Stock s = lockExisting(productId, binId);
        BigDecimal newReserved = s.getReserved().subtract(qty);
        if (newReserved.signum() < 0) {
            throw new BusinessException("Can't release more than is reserved in this bin");
        }
        s.setReserved(newReserved);
        stockRepo.save(s);
    }

    /**
     * Picking finished: the goods physically leave the bin.
     * on_hand drops by what was really picked, reserved drops by what was asked for
     * (a shortfall is released automatically).
     */
    @Transactional
    public void pick(Long productId, Long binId, BigDecimal picked, BigDecimal requested, Long pickTaskId, Long userId) {
        if (picked == null || picked.signum() < 0) {
            throw new BusinessException("Picked quantity can't be negative");
        }
        if (requested == null || requested.signum() <= 0) {
            throw new BusinessException("Requested quantity must be greater than zero");
        }
        if (picked.compareTo(requested) > 0) {
            throw new BusinessException("Can't pick more than was requested");
        }
        Stock s = lockExisting(productId, binId);
        if (s.getReserved().compareTo(requested) < 0) {
            throw new BusinessException("Only " + s.getReserved().stripTrailingZeros().toPlainString()
                    + " is reserved in this bin, but " + requested.stripTrailingZeros().toPlainString() + " was requested");
        }
        s.setOnHand(s.getOnHand().subtract(picked));
        s.setReserved(s.getReserved().subtract(requested));
        stockRepo.save(s);
        if (picked.signum() > 0) {
            record(s, MovementType.PICK, picked.negate(), PICK_TASK, pickTaskId, userId);
        }
    }

    /** Stock-take: "I counted newOnHand in this bin". Writes the difference as an ADJUSTMENT. */
    @Transactional
    public StockDto adjust(Long productId, Long binId, BigDecimal newOnHand, Long userId) {
        if (newOnHand == null || newOnHand.signum() < 0) {
            throw new BusinessException("The counted quantity can't be negative");
        }
        Stock s = lockOrCreate(productId, binId);
        if (newOnHand.compareTo(s.getReserved()) < 0) {
            throw new BusinessException("Can't set stock below the reserved amount ("
                    + s.getReserved().stripTrailingZeros().toPlainString() + ")");
        }
        BigDecimal delta = newOnHand.subtract(s.getOnHand());
        if (delta.signum() == 0) {
            throw new BusinessException("Nothing to adjust: the bin already holds that quantity");
        }
        s.setOnHand(newOnHand);
        stockRepo.save(s);
        record(s, MovementType.ADJUSTMENT, delta, "ADJUSTMENT", null, userId);
        return stockDto(s);
    }

    /** Moves free (unreserved) stock from one bin to another. Returns both rows. */
    @Transactional
    public List<StockDto> transfer(Long productId, Long fromBinId, Long toBinId, BigDecimal qty, Long userId) {
        requirePositive(qty);
        if (fromBinId == null || toBinId == null || fromBinId.equals(toBinId)) {
            throw new BusinessException("Choose two different bins");
        }
        Stock from;
        Stock to;
        // Always lock the lower bin id first, so two opposite transfers can't deadlock each other.
        if (fromBinId < toBinId) {
            from = lockExisting(productId, fromBinId);
            to = lockOrCreate(productId, toBinId);
        } else {
            to = lockOrCreate(productId, toBinId);
            from = lockExisting(productId, fromBinId);
        }
        BigDecimal free = from.getOnHand().subtract(from.getReserved());
        if (free.compareTo(qty) < 0) {
            throw new BusinessException("Not enough free stock in the source bin: "
                    + free.stripTrailingZeros().toPlainString() + " available");
        }
        from.setOnHand(from.getOnHand().subtract(qty));
        to.setOnHand(to.getOnHand().add(qty));
        stockRepo.save(from);
        stockRepo.save(to);
        record(from, MovementType.TRANSFER_OUT, qty.negate(), "TRANSFER", null, userId);
        record(to, MovementType.TRANSFER_IN, qty, "TRANSFER", null, userId);
        return List.of(stockDto(from), stockDto(to));
    }

    // ------------------------------------------------------------------ helpers

    private Stock lockExisting(Long productId, Long binId) {
        return stockRepo.lockByProductAndBin(productId, binId)
                .orElseThrow(() -> new BusinessException("Product " + productId + " has no stock in bin " + binId));
    }

    private Stock lockOrCreate(Long productId, Long binId) {
        return stockRepo.lockByProductAndBin(productId, binId).orElseGet(() -> {
            Product p = productRepo.findById(productId).orElseThrow(() -> new NotFoundException("Product", productId));
            Bin b = binRepo.findById(binId).orElseThrow(() -> new NotFoundException("Bin", binId));
            Stock s = new Stock();
            s.setProduct(p);
            s.setBin(b);
            return stockRepo.save(s);
        });
    }

    private void record(Stock s, MovementType type, BigDecimal qty, String refType, Long refId, Long userId) {
        StockMovement m = new StockMovement();
        m.setProduct(s.getProduct());
        m.setBin(s.getBin());
        m.setType(type);
        m.setQuantity(qty);
        m.setReferenceType(refType);
        m.setReferenceId(refId);
        if (userId != null) {
            User u = userRepo.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
            m.setUser(u);
        }
        movementRepo.save(m);
    }

    private void requirePositive(BigDecimal qty) {
        if (qty == null || qty.signum() <= 0) {
            throw new BusinessException("Quantity must be greater than zero");
        }
    }

    private StockDto stockDto(Stock s) {
        return new StockDto(s.getId(), s.getProduct().getId(), s.getProduct().getSku(), s.getProduct().getName(),
                s.getBin().getId(), s.getBin().getCode(),
                s.getOnHand(), s.getReserved(), s.getOnHand().subtract(s.getReserved()));
    }

    private MovementDto movementDto(StockMovement m) {
        return new MovementDto(m.getId(), m.getProduct().getId(), m.getProduct().getSku(),
                m.getBin().getId(), m.getBin().getCode(), m.getType(), m.getQuantity(),
                m.getReferenceType(), m.getReferenceId(),
                m.getUser() == null ? null : m.getUser().getId(), m.getCreatedAt());
    }
}