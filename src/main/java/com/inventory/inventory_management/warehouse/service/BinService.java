package com.inventory.inventory_management.warehouse.service;

import com.inventory.inventory_management.common.BusinessException;
import com.inventory.inventory_management.common.NotFoundException;
import com.inventory.inventory_management.warehouse.dto.BinDto;
import com.inventory.inventory_management.warehouse.entity.Bin;
import com.inventory.inventory_management.warehouse.entity.Zone;
import com.inventory.inventory_management.warehouse.repository.BinRepository;
import com.inventory.inventory_management.warehouse.repository.ZoneRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BinService {

    private final BinRepository repo;
    private final ZoneRepository zoneRepo;

    public BinService(BinRepository repo, ZoneRepository zoneRepo) {
        this.repo = repo;
        this.zoneRepo = zoneRepo;
    }

    @Transactional(readOnly = true)
    public List<BinDto> findAll() {
        return repo.findAll().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public BinDto get(Long id) {
        return toDto(find(id));
    }

    @Transactional
    public BinDto create(BinDto in) {
        Bin b = new Bin();
        apply(b, in, null);
        return toDto(repo.save(b));
    }

    @Transactional
    public BinDto update(Long id, BinDto in) {
        Bin b = find(id);
        apply(b, in, id);
        return toDto(repo.save(b));
    }

    private Bin find(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Bin", id));
    }

    private void apply(Bin b, BinDto in, Long ownId) {
        if (in.code() == null || in.code().isBlank()) {
            throw new BusinessException("Bin code is required, for example A-01-02");
        }
        if (in.zoneId() == null) {
            throw new BusinessException("zoneId is required");
        }
        String code = in.code().trim();
        repo.findByCode(code).ifPresent(other -> {
            if (!other.getId().equals(ownId)) {
                throw new BusinessException("A bin with code " + code + " already exists");
            }
        });
        Zone zone = zoneRepo.findById(in.zoneId()).orElseThrow(() -> new NotFoundException("Zone", in.zoneId()));
        b.setCode(code);
        b.setZone(zone);
        b.setAisle(in.aisle());
        b.setRack(in.rack());
        b.setShelf(in.shelf());
    }

    private BinDto toDto(Bin b) {
        Zone z = b.getZone();
        return new BinDto(b.getId(), b.getCode(), z.getId(), z.getName(), b.getAisle(), b.getRack(), b.getShelf());
    }
}