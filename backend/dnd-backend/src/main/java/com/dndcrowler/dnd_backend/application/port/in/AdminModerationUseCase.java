package com.dndcrowler.dnd_backend.application.port.in;

import com.dndcrowler.dnd_backend.application.model.AdminDashboard;
import com.dndcrowler.dnd_backend.application.model.PageResult;
import com.dndcrowler.dnd_backend.application.port.in.command.Admin.AdminModerationCommand;
import com.dndcrowler.dnd_backend.application.port.in.query.AdminCampaignSearchCriteria;
import com.dndcrowler.dnd_backend.application.port.in.query.AdminUserSearchCriteria;
import com.dndcrowler.dnd_backend.application.port.in.query.ModerationActionSearchCriteria;
import com.dndcrowler.dnd_backend.domain.model.Campaign.Campaign;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationAction;
import com.dndcrowler.dnd_backend.domain.model.User.User;

public interface AdminModerationUseCase {
	PageResult<User> searchUsers(
			Long currentAdminId,
			AdminUserSearchCriteria criteria);

	User getUser(Long userId, Long currentAdminId);

	User blockUser(Long userId, AdminModerationCommand command);

	User unblockUser(Long userId, AdminModerationCommand command);

	PageResult<Campaign> searchCampaigns(
			Long currentAdminId,
			AdminCampaignSearchCriteria criteria);

	Campaign getCampaign(Long campaignId, Long currentAdminId);

	Campaign hideCampaign(
			Long campaignId,
			AdminModerationCommand command);

	Campaign restoreCampaign(
			Long campaignId,
			AdminModerationCommand command);

	PageResult<ModerationAction> searchActions(
			Long currentAdminId,
			ModerationActionSearchCriteria criteria);

	AdminDashboard getDashboard(Long currentAdminId);
}
