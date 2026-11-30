package com.inventory.inventory_management.common;

/** Thrown when a record with the given id does not exist. */
public class NotFoundException extends RuntimeException {

    public NotFoundException(String what, Object id) {
        super(what + " " + id + " not found");
    }
}
