package com.inventory.inventory_management.outbound.service;

import com.inventory.inventory_management.common.BusinessException;
import com.inventory.inventory_management.common.NotFoundException;
import com.inventory.inventory_management.outbound.dto.CustomerDto;
import com.inventory.inventory_management.outbound.entity.Customer;
import com.inventory.inventory_management.outbound.repository.CustomerRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CustomerService {

    private final CustomerRepository repo;

    public CustomerService(CustomerRepository repo) {
        this.repo = repo;
    }

    @Transactional(readOnly = true)
    public List<CustomerDto> findAll() {
        return repo.findAll().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public CustomerDto get(Long id) {
        return toDto(find(id));
    }

    @Transactional
    public CustomerDto create(CustomerDto in) {
        Customer c = new Customer();
        apply(c, in);
        return toDto(repo.save(c));
    }

    @Transactional
    public CustomerDto update(Long id, CustomerDto in) {
        Customer c = find(id);
        apply(c, in);
        return toDto(repo.save(c));
    }

    private Customer find(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Customer", id));
    }

    private void apply(Customer c, CustomerDto in) {
        if (in.name() == null || in.name().isBlank()) {
            throw new BusinessException("Name is required");
        }
        c.setName(in.name().trim());
        c.setContact(in.contact());
        c.setDeliveryAddress(in.deliveryAddress());
    }

    private CustomerDto toDto(Customer c) {
        return new CustomerDto(c.getId(), c.getName(), c.getContact(), c.getDeliveryAddress());
    }
}