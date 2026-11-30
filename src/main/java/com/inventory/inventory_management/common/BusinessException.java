package com.inventory.inventory_management.common;

/** Thrown when someone breaks a business rule, e.g. shipping an order that is not packed. */
public class BusinessException extends RuntimeException {

    public BusinessException(String message) {
        super(message);
    }
}