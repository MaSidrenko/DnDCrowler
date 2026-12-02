package com.dndcrowler.dnd_backend.application.port.out.Admin;

import com.dndcrowler.dnd_backend.application.model.PageResult;
import com.dndcrowler.dnd_backend.application.port.in.query.ModerationActionSearchCriteria;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationAction;

public interface ModerationActionRepositoryPort {
	ModerationAction save(ModerationAction action);

	PageResult<ModerationAction> searchActions(
			ModerationActionSearchCriteria criteria);
}
