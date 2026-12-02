package com.dndcrowler.dnd_backend.adapter.out.persistence.moderation;

import java.time.Instant;

import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationAction;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationActionType;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationTargetType;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "moderation_actions")
public class ModerationActionJpaEntity {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;
	private Long adminId;
	@Enumerated(EnumType.STRING)
	private ModerationTargetType targetType;
	private Long targetId;
	@Enumerated(EnumType.STRING)
	private ModerationActionType actionType;
	@Column(nullable = false, columnDefinition = "TEXT")
	private String reason;
	private Instant createdAt;

	protected ModerationActionJpaEntity() {
	}

	public ModerationActionJpaEntity(ModerationAction action) {
		this.id = action.id();
		this.adminId = action.adminId();
		this.targetType = action.targetType();
		this.targetId = action.targetId();
		this.actionType = action.actionType();
		this.reason = action.reason();
		this.createdAt = action.createdAt();
	}

	public ModerationAction toDomain() {
		return new ModerationAction(
				id,
				adminId,
				targetType,
				targetId,
				actionType,
				reason,
				createdAt);
	}
}
