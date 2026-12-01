package com.inventory.inventory_management.crm;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/crm")
public class CrmController {

    private final CrmService service;

    public CrmController(CrmService service) {
        this.service = service;
    }

    /** Customer segments (RFM + K-Means), computed from the current orders. */
    @GetMapping("/segments")
    public CrmSegmentationDto segments() {
        return service.segments();
    }
}
