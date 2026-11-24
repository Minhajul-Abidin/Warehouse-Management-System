package com.inventory.inventory_management.warehouse.service;

import com.inventory.inventory_management.common.BusinessException;
import com.inventory.inventory_management.common.NotFoundException;
import com.inventory.inventory_management.warehouse.dto.ZoneDto;
import com.inventory.inventory_management.warehouse.entity.Zone;
import com.inventory.inventory_management.warehouse.repository.ZoneRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ZoneService {

    private final ZoneRepository repo;

    public ZoneService(ZoneRepository repo) {
        this.repo = repo;
    }

    @Transactional(readOnly = true)
    public List<ZoneDto> findAll() {
        return repo.findAll().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public ZoneDto get(Long id) {
        return toDto(find(id));
    }

    @Transactional
    public ZoneDto create(ZoneDto in) {
        Zone z = new Zone();
        apply(z, in);
        return toDto(repo.save(z));
    }

    @Transactional
    public ZoneDto update(Long id, ZoneDto in) {
        Zone z = find(id);
        apply(z, in);
        return toDto(repo.save(z));
    }

    private Zone find(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Zone", id));
    }

    private void apply(Zone z, ZoneDto in) {
        if (in.name() == null || in.name().isBlank()) {
            throw new BusinessException("Name is required");
        }
        if (in.type() == null) {
            throw new BusinessException("Zone type is required (RECEIVING, STORAGE, COLD, PICKING, PACKING or SHIPPING)");
        }
        z.setName(in.name().trim());
        z.setType(in.type());
    }

    private ZoneDto toDto(Zone z) {
        return new ZoneDto(z.getId(), z.getName(), z.getType());
    }
}