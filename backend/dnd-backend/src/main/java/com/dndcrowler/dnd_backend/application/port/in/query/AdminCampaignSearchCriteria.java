package com.dndcrowler.dnd_backend.application.port.in.query;

import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignModerationStatus;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignStatus;

public record AdminCampaignSearchCriteria(
		String query,
		CampaignModerationStatus moderationStatus,
		CampaignStatus campaignStatus,
		int page,
		int size) {
	public AdminCampaignSearchCriteria {
		query = query == null || query.isBlank() ? null : query.trim();
		if (page < 0 || size < 1 || size > 100) {
			throw new IllegalArgumentException(
					"Page must be non-negative and size must be between 1 and 100");
		}
	}
}
