package com.dndcrowler.dnd_backend.application.port.out.Admin;

import com.dndcrowler.dnd_backend.application.model.PageResult;
import com.dndcrowler.dnd_backend.application.port.in.query.AdminCampaignSearchCriteria;
import com.dndcrowler.dnd_backend.domain.model.Campaign.Campaign;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignModerationStatus;

public interface AdminCampaignRepositoryPort {
	PageResult<Campaign> searchCampaigns(
			AdminCampaignSearchCriteria criteria);

	long countCampaigns();

	long countCampaignsByModerationStatus(
			CampaignModerationStatus status);
}
