package com.sunfeax.citeria.entity;

import java.util.UUID;
import java.time.Instant;
import java.util.List;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.Formula;

import com.sunfeax.citeria.enums.AccountKind;
import com.sunfeax.citeria.enums.UserRole;
import com.sunfeax.citeria.enums.UserType;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "users")
@Setter
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class UserEntity {

    @Column(name = "id")
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "first_name", nullable = false)
    private String firstName;

    @Column(name = "last_name", nullable = false)
    private String lastName;

    @Column(name = "email", nullable = false, unique = true)
    private String email;

    @Column(name = "phone", length = 20, unique = true)
    private String phone;

    @Column(name = "password")
    private String password;

    @Column(name = "google_id", unique = true)
    private String googleId;

    @Column(name = "about", length = 1000)
    private String about;

    @Column(name = "role", nullable = false)
    @Enumerated(EnumType.STRING)
    private UserRole role = UserRole.USER;

    @Column(name = "type", nullable = false)
    @Enumerated(EnumType.STRING)
    private UserType type = UserType.CLIENT;

    @Column(name = "kind", nullable = false, length = 16)
    @Enumerated(EnumType.STRING)
    private AccountKind kind = AccountKind.REGISTERED;

    @Column(name = "demo_group")
    private UUID demoGroup;

    @Column(name = "is_active", nullable = false)
    private boolean isActive = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    @CreationTimestamp
    private Instant createdAt;

    @Formula("(SELECT a.updated_at FROM user_avatars a WHERE a.user_id = id)")
    private Instant avatarUpdatedAt;

    @OneToMany(mappedBy = "client")
    private List<AppointmentEntity> clientAppointments;

    public Long getAvatarVersion() {
        return avatarUpdatedAt == null ? null : avatarUpdatedAt.toEpochMilli();
    }
}
