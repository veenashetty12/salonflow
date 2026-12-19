package com.salonflow.service;

import com.salonflow.domain.Customer;
import com.salonflow.dto.Dtos.AppointmentDto;
import com.salonflow.dto.Dtos.CustomerDetailDto;
import com.salonflow.dto.Dtos.CustomerDto;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.AppointmentRepository;
import com.salonflow.repository.CustomerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final AppointmentRepository appointmentRepository;
    private final BookingService bookingService;

    public CustomerService(
            CustomerRepository customerRepository,
            AppointmentRepository appointmentRepository,
            BookingService bookingService) {
        this.customerRepository = customerRepository;
        this.appointmentRepository = appointmentRepository;
        this.bookingService = bookingService;
    }

    @Transactional(readOnly = true)
    public List<CustomerDto> searchCustomers(String query) {
        List<Customer> customers = (query != null && !query.isBlank())
                ? customerRepository.searchByQuery(query.trim())
                : customerRepository.findAllByOrderByCreatedAtDesc();
        return customers
                .stream()
                .map(c -> {
                    long count = appointmentRepository.findByCustomerIdWithDetails(c.getId()).size();
                    return new CustomerDto(c.getId(), c.getFullName(), c.getEmail(), c.getPhone(), count, c.getCreatedAt());
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public CustomerDetailDto getCustomerDetail(Long id) {
        Customer c = customerRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Customer not found."));
        List<AppointmentDto> history = appointmentRepository.findByCustomerIdWithDetails(id)
                .stream()
                .map(bookingService::toDto)
                .toList();
        CustomerDto customerDto = new CustomerDto(
                c.getId(), c.getFullName(), c.getEmail(), c.getPhone(), history.size(), c.getCreatedAt()
        );
        return new CustomerDetailDto(customerDto, history);
    }
}
