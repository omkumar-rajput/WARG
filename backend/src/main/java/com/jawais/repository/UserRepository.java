package com.jawais.repository;

import com.jawais.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByOrganizationIdAndEmailIgnoreCase(UUID organizationId, String email);

    boolean existsByOrganizationIdAndEmailIgnoreCase(UUID organizationId, String email);

    boolean existsByEmailIgnoreCase(String email);

    List<User> findAllByOrganizationIdOrderByCreatedAtAsc(UUID organizationId);
}
