package com.dndcrowler.dnd_backend.domain.exception.campaign;

public class InvalidCampaignModerationStateException
		extends IllegalArgumentException {
	public InvalidCampaignModerationStateException(String message) {
		super(message);
	}
}
