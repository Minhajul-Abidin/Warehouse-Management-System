package com.inventory.inventory_management.outbound.controller;

import com.inventory.inventory_management.outbound.dto.DispatchRequest;
import com.inventory.inventory_management.outbound.dto.FulfilmentDto;
import com.inventory.inventory_management.outbound.dto.PackRequest;
import com.inventory.inventory_management.outbound.dto.PickCompleteRequest;
import com.inventory.inventory_management.outbound.dto.PickTaskDto;
import com.inventory.inventory_management.outbound.entity.PickTaskStatus;
import com.inventory.inventory_management.outbound.service.FulfilmentService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class FulfilmentController {

    private final FulfilmentService service;

    public FulfilmentController(FulfilmentService service) {
        this.service = service;
    }

    /** GET /api/pick-tasks or ?status=OPEN */
    @GetMapping("/pick-tasks")
    public List<PickTaskDto> tasks(@RequestParam(required = false) PickTaskStatus status) {
        return service.findTasks(status);
    }

    @GetMapping("/pick-tasks/{id}")
    public PickTaskDto task(@PathVariable Long id) {
        return service.getTask(id);
    }

    /** The body is optional: send nothing to pick every line in full. */
    @PostMapping("/pick-tasks/{id}/complete")
    public PickTaskDto complete(@PathVariable Long id, @RequestBody(required = false) PickCompleteRequest body) {
        return service.completePick(id, body);
    }

    @PostMapping("/orders/{id}/pack")
    public FulfilmentDto pack(@PathVariable Long id, @RequestBody PackRequest body) {
        return service.pack(id, body);
    }

    @PostMapping("/orders/{id}/dispatch")
    public FulfilmentDto dispatch(@PathVariable Long id, @RequestBody DispatchRequest body) {
        return service.dispatch(id, body);
    }

    @GetMapping("/orders/{id}/fulfilment")
    public FulfilmentDto fulfilment(@PathVariable Long id) {
        return service.getFulfilment(id);
    }
}