package com.sunfeax.citeria.repository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.sunfeax.citeria.entity.UserEntity;
import com.sunfeax.citeria.enums.AccountKind;
import com.sunfeax.citeria.enums.UserType;

@Repository
public interface UserRepository extends JpaRepository<UserEntity, UUID>, JpaSpecificationExecutor<UserEntity> {
    boolean existsByEmail(String email);
    boolean existsByPhone(String phone);
    boolean existsByEmailAndIdNot(String email, UUID id);
    boolean existsByPhoneAndIdNot(String phone, UUID id);
    Optional<UserEntity> findByEmail(String email);
    Optional<UserEntity> findByGoogleId(String googleId);

    Optional<UserEntity> findByDemoGroupAndType(UUID demoGroup, UserType type);

    List<UserEntity> findByKindAndTypeAndIsActiveTrue(AccountKind kind, UserType type);

    long countByKind(AccountKind kind);

    @Query(value = "select cast(pg_advisory_xact_lock(hashtext('citeria-demo-accounts')) as text)", nativeQuery = true)
    String lockDemoCreation();

    @Query("""
        select u.id from UserEntity u
        where u.kind <> com.sunfeax.citeria.enums.AccountKind.SHOWCASE
          and u.role <> com.sunfeax.citeria.enums.UserRole.ADMIN
          and u.createdAt < :cutoff
    """)
    List<UUID> findVisitorIdsCreatedBefore(@Param("cutoff") Instant cutoff);

    @Modifying
    @Query("delete from UserEntity u where u.id in :ids")
    void deleteByIds(@Param("ids") Collection<UUID> ids);
}
