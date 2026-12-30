package com.jawais.service;

import com.jawais.domain.Organization;
import com.jawais.dto.CreateOrganizationRequest;
import com.jawais.dto.OrganizationResponse;
import com.jawais.exception.ConflictException;
import com.jawais.exception.NotFoundException;
import com.jawais.repository.OrganizationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrganizationService {

    private final OrganizationRepository organizationRepository;

    public OrganizationService(OrganizationRepository organizationRepository) {
        this.organizationRepository = organizationRepository;
    }

    @Transactional
    public OrganizationResponse create(CreateOrganizationRequest request) {
        if (organizationRepository.existsBySlug(request.slug())) {
            throw new ConflictException("Organization slug already exists: " + request.slug());
        }
        Organization saved = organizationRepository.save(new Organization(request.name().trim(), request.slug()));
        return OrganizationResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public OrganizationResponse getBySlug(String slug) {
        Organization org = organizationRepository.findBySlug(slug)
                .orElseThrow(() -> new NotFoundException("Organization not found: " + slug));
        return OrganizationResponse.from(org);
    }
}
