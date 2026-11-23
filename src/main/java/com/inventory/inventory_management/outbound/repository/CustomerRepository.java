package com.inventory.inventory_management.outbound.repository;

import com.inventory.inventory_management.outbound.entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
}
