package com.dndcrowler.dnd_backend.application.service.exception;

public class CampaignHiddenException extends RuntimeException {
	public CampaignHiddenException(Long campaignId) {
		super("Campaign is hidden by moderation: " + campaignId);
	}
}
