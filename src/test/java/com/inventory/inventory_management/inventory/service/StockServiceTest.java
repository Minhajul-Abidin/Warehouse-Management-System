package com.inventory.inventory_management.inventory.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.inventory.inventory_management.common.BusinessException;
import com.inventory.inventory_management.inventory.dto.StockDto;
import com.inventory.inventory_management.inventory.entity.MovementType;
import com.inventory.inventory_management.inventory.entity.Stock;
import com.inventory.inventory_management.inventory.entity.StockMovement;
import com.inventory.inventory_management.inventory.repository.StockMovementRepository;
import com.inventory.inventory_management.inventory.repository.StockRepository;
import com.inventory.inventory_management.product.entity.Product;
import com.inventory.inventory_management.product.repository.ProductRepository;
import com.inventory.inventory_management.user.repository.UserRepository;
import com.inventory.inventory_management.warehouse.entity.Bin;
import com.inventory.inventory_management.warehouse.repository.BinRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/**
 * Unit tests for StockService (no database): the repositories are mocks, so only the
 * business rules of the service are tested.
 */
@ExtendWith(MockitoExtension.class)
class StockServiceTest {

    @Mock StockRepository stockRepo;
    @Mock StockMovementRepository movementRepo;
    @Mock ProductRepository productRepo;
    @Mock BinRepository binRepo;
    @Mock UserRepository userRepo;

    @InjectMocks StockService service;

    /** A stock row with the given quantities, in a mocked product and bin. */
    private static Stock row(String onHand, String reserved) {
        Stock s = new Stock();
        s.setProduct(mock(Product.class));
        s.setBin(mock(Bin.class));
        s.setOnHand(new BigDecimal(onHand));
        s.setReserved(new BigDecimal(reserved));
        return s;
    }

    private static BigDecimal bd(String v) {
        return new BigDecimal(v);
    }

    // ---------------------------------------------------------------- T1 / T2 reserve

    @Test
    void reserve_setsAsideQuantityWhenEnoughIsFree() {                       // T1
        Stock s = row("10", "0");
        when(stockRepo.lockAvailableByProduct(1L)).thenReturn(List.of(s));

        List<StockService.Allocation> result = service.reserve(1L, bd("5"));

        assertThat(s.getReserved()).isEqualByComparingTo("5");
        assertThat(s.getOnHand()).isEqualByComparingTo("10");           // nothing leaves yet
        assertThat(result).hasSize(1);
        assertThat(result.get(0).quantity()).isEqualByComparingTo("5");
    }

    @Test
    void reserve_spreadsOverSeveralBinsOldestFirst() {
        Stock first = row("3", "0");
        Stock second = row("10", "0");
        when(stockRepo.lockAvailableByProduct(1L)).thenReturn(List.of(first, second));

        List<StockService.Allocation> result = service.reserve(1L, bd("5"));

        assertThat(first.getReserved()).isEqualByComparingTo("3");
        assertThat(second.getReserved()).isEqualByComparingTo("2");
        assertThat(result).hasSize(2);
    }

    @Test
    void reserve_failsWhenNotEnoughFreeStock() {                             // T2
        when(stockRepo.lockAvailableByProduct(1L)).thenReturn(List.of(row("3", "0")));

        assertThatThrownBy(() -> service.reserve(1L, bd("5")))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Not enough stock");
    }

    @Test
    void reserve_rejectsZeroQuantity() {
        assertThatThrownBy(() -> service.reserve(1L, BigDecimal.ZERO))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("greater than zero");
    }

    // ---------------------------------------------------------------- release

    @Test
    void release_cannotGiveBackMoreThanReserved() {
        when(stockRepo.lockByProductAndBin(1L, 2L)).thenReturn(Optional.of(row("10", "2")));

        assertThatThrownBy(() -> service.release(1L, 2L, bd("3")))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("more than is reserved");
    }

    // ---------------------------------------------------------------- pick

    @Test
    void pick_shortPickLowersOnHandByPickedAndReservedByRequested() {
        Stock s = row("10", "5");
        when(stockRepo.lockByProductAndBin(1L, 2L)).thenReturn(Optional.of(s));

        service.pick(1L, 2L, bd("3"), bd("5"), 99L, null);

        assertThat(s.getOnHand()).isEqualByComparingTo("7");            // 10 - 3 picked
        assertThat(s.getReserved()).isEqualByComparingTo("0");          // 5 requested released
        ArgumentCaptor<StockMovement> m = ArgumentCaptor.forClass(StockMovement.class);
        verify(movementRepo).save(m.capture());
        assertThat(m.getValue().getType()).isEqualTo(MovementType.PICK);
        assertThat(m.getValue().getQuantity()).isEqualByComparingTo("-3");
    }

    @Test
    void pick_cannotPickMoreThanRequested() {
        assertThatThrownBy(() -> service.pick(1L, 2L, bd("6"), bd("5"), 99L, null))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("more than was requested");
        verify(stockRepo, never()).save(any());
    }

    // ---------------------------------------------------------------- receive

    @Test
    void receive_addsToOnHandAndWritesReceiptMovement() {
        Stock s = row("4", "0");
        when(stockRepo.lockByProductAndBin(1L, 2L)).thenReturn(Optional.of(s));

        service.receive(1L, 2L, bd("6"), "PURCHASE_ORDER", 7L, null);

        assertThat(s.getOnHand()).isEqualByComparingTo("10");
        ArgumentCaptor<StockMovement> m = ArgumentCaptor.forClass(StockMovement.class);
        verify(movementRepo).save(m.capture());
        assertThat(m.getValue().getType()).isEqualTo(MovementType.RECEIPT);
        assertThat(m.getValue().getQuantity()).isEqualByComparingTo("6");
    }

    // ---------------------------------------------------------------- T3 adjust

    @Test
    void adjust_cannotSetStockBelowReserved() {                              // T3
        when(stockRepo.lockByProductAndBin(1L, 2L)).thenReturn(Optional.of(row("10", "6")));

        assertThatThrownBy(() -> service.adjust(1L, 2L, bd("4"), null))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("below the reserved amount");
        verify(movementRepo, never()).save(any());
    }

    @Test
    void adjust_cannotBeNegative() {
        assertThatThrownBy(() -> service.adjust(1L, 2L, bd("-1"), null))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("can't be negative");
    }

    @Test
    void adjust_writesTheDifferenceAsAdjustmentMovement() {
        Stock s = row("10", "0");
        when(stockRepo.lockByProductAndBin(1L, 2L)).thenReturn(Optional.of(s));

        service.adjust(1L, 2L, bd("7"), null);

        assertThat(s.getOnHand()).isEqualByComparingTo("7");
        ArgumentCaptor<StockMovement> m = ArgumentCaptor.forClass(StockMovement.class);
        verify(movementRepo).save(m.capture());
        assertThat(m.getValue().getType()).isEqualTo(MovementType.ADJUSTMENT);
        assertThat(m.getValue().getQuantity()).isEqualByComparingTo("-3");
    }

    // ---------------------------------------------------------------- T4 transfer

    @Test
    void transfer_movesFreeStockAndWritesTwoMovements() {                    // T4
        Stock from = row("10", "2");
        Stock to = row("0", "0");
        when(stockRepo.lockByProductAndBin(1L, 1L)).thenReturn(Optional.of(from));
        when(stockRepo.lockByProductAndBin(1L, 2L)).thenReturn(Optional.of(to));

        List<StockDto> result = service.transfer(1L, 1L, 2L, bd("5"), null);

        assertThat(from.getOnHand()).isEqualByComparingTo("5");
        assertThat(to.getOnHand()).isEqualByComparingTo("5");
        assertThat(result).hasSize(2);
        ArgumentCaptor<StockMovement> m = ArgumentCaptor.forClass(StockMovement.class);
        verify(movementRepo, times(2)).save(m.capture());
        assertThat(m.getAllValues()).extracting(StockMovement::getType)
                .containsExactlyInAnyOrder(MovementType.TRANSFER_OUT, MovementType.TRANSFER_IN);
    }

    @Test
    void transfer_cannotMoveReservedStock() {
        // 10 on hand but 8 reserved: only 2 are free
        when(stockRepo.lockByProductAndBin(1L, 1L)).thenReturn(Optional.of(row("10", "8")));
        when(stockRepo.lockByProductAndBin(1L, 2L)).thenReturn(Optional.of(row("0", "0")));

        assertThatThrownBy(() -> service.transfer(1L, 1L, 2L, bd("5"), null))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Not enough free stock");
        verify(movementRepo, never()).save(any());
    }

    @Test
    void transfer_needsTwoDifferentBins() {
        assertThatThrownBy(() -> service.transfer(1L, 1L, 1L, bd("5"), null))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("two different bins");
    }
}
