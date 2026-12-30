package com.jawais.service;

import com.jawais.domain.Organization;
import com.jawais.dto.CreateOrganizationRequest;
import com.jawais.dto.OrganizationResponse;
import com.jawais.exception.ConflictException;
import com.jawais.exception.NotFoundException;
import com.jawais.repository.OrganizationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrganizationServiceTest {

    @Mock
    private OrganizationRepository organizationRepository;

    private OrganizationService organizationService;

    @BeforeEach
    void setUp() {
        organizationService = new OrganizationService(organizationRepository);
    }

    @Test
    void create_savesAndReturnsTrimmedOrganization() {
        when(organizationRepository.existsBySlug("apex-jee")).thenReturn(false);
        when(organizationRepository.save(any(Organization.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        OrganizationResponse response = organizationService.create(
                new CreateOrganizationRequest("  Apex JEE  ", "apex-jee")
        );

        assertThat(response.name()).isEqualTo("Apex JEE");
        assertThat(response.slug()).isEqualTo("apex-jee");
    }

    @Test
    void create_throwsConflictWhenSlugExists() {
        when(organizationRepository.existsBySlug("apex-jee")).thenReturn(true);

        assertThatThrownBy(() -> organizationService.create(
                new CreateOrganizationRequest("Apex JEE", "apex-jee")
        ))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("apex-jee");
    }

    @Test
    void getBySlug_throwsNotFoundWhenMissing() {
        when(organizationRepository.findBySlug("missing")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> organizationService.getBySlug("missing"))
                .isInstanceOf(NotFoundException.class)
                .hasMessageContaining("missing");
    }
}
