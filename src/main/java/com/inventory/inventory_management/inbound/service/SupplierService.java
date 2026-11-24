package com.inventory.inventory_management.inbound.service;

import com.inventory.inventory_management.common.BusinessException;
import com.inventory.inventory_management.common.NotFoundException;
import com.inventory.inventory_management.inbound.dto.SupplierDto;
import com.inventory.inventory_management.inbound.entity.Supplier;
import com.inventory.inventory_management.inbound.repository.SupplierRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SupplierService {

    private final SupplierRepository repo;

    public SupplierService(SupplierRepository repo) {
        this.repo = repo;
    }

    @Transactional(readOnly = true)
    public List<SupplierDto> findAll() {
        return repo.findAll().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public SupplierDto get(Long id) {
        return toDto(find(id));
    }

    @Transactional
    public SupplierDto create(SupplierDto in) {
        Supplier s = new Supplier();
        apply(s, in);
        return toDto(repo.save(s));
    }

    @Transactional
    public SupplierDto update(Long id, SupplierDto in) {
        Supplier s = find(id);
        apply(s, in);
        return toDto(repo.save(s));
    }

    private Supplier find(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Supplier", id));
    }

    private void apply(Supplier s, SupplierDto in) {
        if (in.name() == null || in.name().isBlank()) {
            throw new BusinessException("Name is required");
        }
        s.setName(in.name().trim());
        s.setContactName(in.contactName());
        s.setEmail(in.email());
        s.setPhone(in.phone());
    }

    private SupplierDto toDto(Supplier s) {
        return new SupplierDto(s.getId(), s.getName(), s.getContactName(), s.getEmail(), s.getPhone());
    }
}