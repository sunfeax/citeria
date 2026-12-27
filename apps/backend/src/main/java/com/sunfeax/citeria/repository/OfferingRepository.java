package com.sunfeax.citeria.repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.sunfeax.citeria.entity.OfferingEntity;
import com.sunfeax.citeria.enums.AccountKind;

@Repository
public interface OfferingRepository extends JpaRepository<OfferingEntity, UUID>, JpaSpecificationExecutor<OfferingEntity> {
    @Override
    @EntityGraph(attributePaths = "specialist")
    Page<OfferingEntity> findAll(Specification<OfferingEntity> spec, Pageable pageable);

    boolean existsBySpecialistIdAndNameIgnoreCase(UUID specialistId, String name);
    boolean existsBySpecialistIdAndNameIgnoreCaseAndIdNot(UUID specialistId, String name, UUID id);
    List<OfferingEntity> findBySpecialistIdAndIsActiveTrue(UUID specialistId);

    List<OfferingEntity> findBySpecialistKindAndSpecialistIsActiveTrueAndIsActiveTrue(AccountKind kind);

    @Modifying
    @Query("delete from OfferingEntity o where o.specialist.id in :userIds")
    void deleteBySpecialists(@Param("userIds") Collection<UUID> userIds);
}
