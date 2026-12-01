package com.dndcrowler.dnd_backend.adapter.in.web.admin.dto;

import com.dndcrowler.dnd_backend.application.model.AdminDashboard;

public record AdminDashboardResponse(
		long totalUsers,
		long activeUsers,
		long blockedUsers,
		long totalCampaigns,
		long visibleCampaigns,
		long hiddenCampaigns) {
	public static AdminDashboardResponse from(AdminDashboard dashboard) {
		return new AdminDashboardResponse(
				dashboard.totalUsers(),
				dashboard.activeUsers(),
				dashboard.blockedUsers(),
				dashboard.totalCampaigns(),
				dashboard.visibleCampaigns(),
				dashboard.hiddenCampaigns());
	}
}
