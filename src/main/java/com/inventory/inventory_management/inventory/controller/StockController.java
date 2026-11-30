package com.inventory.inventory_management.inventory.controller;

import com.inventory.inventory_management.inventory.dto.AdjustRequest;
import com.inventory.inventory_management.inventory.dto.MovementDto;
import com.inventory.inventory_management.inventory.dto.StockDto;
import com.inventory.inventory_management.inventory.dto.TransferRequest;
import com.inventory.inventory_management.inventory.service.StockService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/stock")
public class StockController {

    private final StockService service;

    public StockController(StockService service) {
        this.service = service;
    }

    /** GET /api/stock or GET /api/stock?productId=1 */
    @GetMapping
    public List<StockDto> all(@RequestParam(required = false) Long productId) {
        return service.findAll(productId);
    }

    /** GET /api/stock/movements or ?productId=1 : the audit log, newest first. */
    @GetMapping("/movements")
    public List<MovementDto> movements(@RequestParam(required = false) Long productId) {
        return service.movements(productId);
    }

    @PostMapping("/adjust")
    public StockDto adjust(@RequestBody AdjustRequest body) {
        return service.adjust(body.productId(), body.binId(), body.newOnHand(), body.userId());
    }

    @PostMapping("/transfer")
    public List<StockDto> transfer(@RequestBody TransferRequest body) {
        return service.transfer(body.productId(), body.fromBinId(), body.toBinId(), body.quantity(), body.userId());
    }
}