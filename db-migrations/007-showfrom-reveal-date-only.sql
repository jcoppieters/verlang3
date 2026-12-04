-- `items.showfrom` is the giver's reveal date: the date from which the list
-- owner may see that an item was donated, by whom, and with which message.
-- It used to double as an owner-set "only publish this item from this date"
-- field, which let a donation overwrite the owner's schedule (and vice versa).
-- Owner-side scheduling has been removed, so clear every value that cannot be
-- a giver's reveal date: only donated items ('S') carry one.
UPDATE items SET showfrom = NULL WHERE status <> 'S';
