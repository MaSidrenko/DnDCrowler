package com.dndcrowler.dnd_backend.adapter.in.web.admin.dto;

import java.time.Instant;

import com.dndcrowler.dnd_backend.adapter.in.web.campaign.DTO.Response.CampaignScheduleResponse;
import com.dndcrowler.dnd_backend.domain.model.Campaign.Campaign;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignFormat;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignModerationStatus;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignStatus;

public record AdminCampaignResponse(
		Long id,
		Long gameMasterId,
		String name,
		String description,
		CampaignStatus status,
		CampaignFormat format,
		int maxPlayerCount,
		int minLevel,
		int maxLevel,
		CampaignScheduleResponse schedule,
		String requirements,
		CampaignModerationStatus moderationStatus,
		String moderationReason,
		Instant moderatedAt,
		Instant createdAt,
		Instant updatedAt) {
	public static AdminCampaignResponse from(Campaign campaign) {
		return new AdminCampaignResponse(
				campaign.id(),
				campaign.gameMasterId(),
				campaign.name(),
				campaign.description(),
				campaign.status(),
				campaign.format(),
				campaign.maxPlayerCount(),
				campaign.minLevel(),
				campaign.maxLevel(),
				CampaignScheduleResponse.from(campaign.schedule()),
				campaign.requirements(),
				campaign.moderationStatus(),
				campaign.moderationReason(),
				campaign.moderatedAt(),
				campaign.createdAt(),
				campaign.updatedAt());
	}
}
