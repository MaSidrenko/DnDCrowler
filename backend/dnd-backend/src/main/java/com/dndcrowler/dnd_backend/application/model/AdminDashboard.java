package com.dndcrowler.dnd_backend.application.model;

public record AdminDashboard(
		long totalUsers,
		long activeUsers,
		long blockedUsers,
		long totalCampaigns,
		long visibleCampaigns,
		long hiddenCampaigns) {
}
