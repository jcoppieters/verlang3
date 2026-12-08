/**
 * Items Management - Display and manage items in lists
 */

/**
 * Auto-format URL field to add https:// prefix
 */
function setupUrlAutoFormat(inputId) {
  const urlInput = document.getElementById(inputId);
  if (urlInput) {
    urlInput.addEventListener('input', function(e) {
      const value = e.target.value.trim();
      if (value && !value.startsWith('http://') && !value.startsWith('https://')) {
        e.target.value = 'https://' + value;
      }
    });
  }
}

/**
 * Render List Detail Page (with items)
 */
async function renderListDetailPage(listId) {
  ui.showLoading(t('loading_list'));
  
  try {
    const response = await listsAPI.get(listId);
    
    if (!response.success) {
      throw new Error(response.error);
    }
    
    const { list, items } = response;
    const isOwner = list.isOwner;
    
    // Format last update date
    const lastUpdate = list.lastupdate ? new Date(list.lastupdate).toLocaleString('nl-NL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }) : '';
    
    const main = document.getElementById('mainContent');
    main.innerHTML = `
      <div class="container">
        <!-- Header -->
        <div class="mb-6">
          <div class="flex justify-between items-start mb-4 list-header">
            <h1 style="font-size: var(--text-3xl); font-weight: var(--font-bold); margin-bottom: 0; flex: 1;">
              ${escapeHtml(list.name)}
            </h1>
            <div class="flex items-center gap-2 list-header-actions">
              ${isOwner ? `
                <button class="btn btn-sm btn-secondary" data-action="shareListModal" data-id="${listId}" data-name="${escapeHtml(list.name)}" title="${t('share_list')}">
                  📤
                </button>
                <button class="btn btn-sm btn-secondary list-edit-btn" data-action="editList" data-id="${listId}" data-name="${escapeHtml(list.name)}" data-public="${list.public}" title="${t('edit')}">
                  ✏️ 
                </button>
                <button class="btn btn-sm btn-primary" data-action="showAddItemModal" data-id="${listId}" title="${t('add_item_title')}">
                  + ${t('add')}
                </button>
              ` : `
                <button class="btn btn-sm btn-secondary" data-action="unfollowList" data-id="${listId}" data-name="${escapeHtml(list.name)}" title="${t('unfollow')}">
                  ✖ ${t('unfollow')}
                </button>
              `}
            </div>
          </div>
          <p class="text-muted">
            ${isOwner ? t('your_list') : `${t('by')} ${escapeHtml(list.ownerName)}`} • 
            ${items.length} ${t('items')}
            ${lastUpdate ? `<br><span style="font-size: var(--text-sm);">${t('last_update')}: ${lastUpdate}</span>` : ''}
          </p>
        </div>
        
        <!-- Items Grid -->
        <div class="grid grid-cols-1" id="itemsContainer">
          ${items.length === 0 ? renderEmptyItemsState(isOwner) : items.map(item => renderItemCard(item, isOwner)).join('')}
        </div>

        ${items.length > 0 ? '<div id="adSlotListDetail" style="margin-top: var(--space-8);"></div>' : ''}
      </div>
    `;

    // Initialize drag and drop for owners
    if (isOwner && items.length > 0) {
      initializeDragAndDrop();
    }

    // Only render ads on lists that actually have content
    if (items.length > 0) {
      renderAdSlot('adSlotListDetail');
    }
  } catch (error) {
    ui.showError(error.message || t('failed_to_load_list'));
  }
}

/**
 * Render item card
 */
function renderItemCard(item, isOwner) {
  // The backend already redacts reservation/donation status for the owner's
  // own items (unless the donor opted into an early reveal), so it's always
  // safe to render whatever status comes back.
  const statusBadge = getStatusBadge(item.status);
  const canInteract = !isOwner && item.status === 'A';
  
  return `
    <div class="card item-card" ${isOwner ? `data-item-id="${item.id}" data-item-priority="${item.priority || 50}"` : ''}>
      ${isOwner ? '<div class="drag-handle" draggable="true"><span class="drag-icon"></span></div>' : ''}
      
      <!-- Mobile Layout -->
      <div class="item-card-mobile">
        <div class="item-header-mobile">
          <h3 class="card-title" style="flex: 1; margin-bottom: 0;">${escapeHtml(item.name)}</h3>
          <div class="item-actions-mobile">
            ${isOwner ? renderOwnerActions(item) : renderGuestActions(item, canInteract)}
          </div>
        </div>
        
        ${item.description ? `<p class="text-muted mb-3">${escapeHtml(item.description)}</p>` : ''}
        
        <div class="item-footer-mobile">
          <div class="flex gap-4 text-small text-muted">
            ${item.url ? `<a href="${escapeHtml(item.url)}" target="_blank" class="text-primary">🔗 ${t('link')}</a>` : ''}
            ${item.price ? `<span>💰 ${escapeHtml(item.price)}€</span>` : ''}
          </div>
          ${statusBadge ? `<div>${statusBadge}</div>` : ''}
        </div>
        
        ${!isOwner && item.status === 'R' && item.username ? `
          <p class="text-small" style="color: var(--color-warning); margin-top: var(--space-2);">
            ${t('reserved_by')} ${escapeHtml(item.username)}
          </p>
        ` : ''}
        
        ${!isOwner && item.status === 'S' && item.username ? `
          <p class="text-small" style="color: var(--color-success); margin-top: var(--space-2);">
            ${t('donated_by')} ${escapeHtml(item.username)}
          </p>
        ` : ''}
        
        ${isOwner && item.status === 'S' && item.username ? `
          <p class="text-small" style="color: var(--color-success); margin-top: var(--space-2);">
            ${t('donated_by')} ${escapeHtml(item.username)}
            ${item.givencomment ? `<br><em>"${escapeHtml(item.givencomment)}"</em>` : ''}
          </p>
        ` : ''}
      </div>
      
      <!-- Desktop Layout -->
      <div class="item-card-desktop">
        <div class="flex justify-between items-start gap-4">
          <!-- Item Details -->
          <div style="flex: 1;">
            <div class="flex items-start justify-between gap-3 mb-2">
              <h3 class="card-title" style="flex: 1;">${escapeHtml(item.name)}</h3>
              ${statusBadge}
            </div>
            
            ${item.description ? `<p class="text-muted mb-3">${escapeHtml(item.description)}</p>` : ''}
            
            <div class="flex gap-4 text-small text-muted mb-3">
              ${item.url ? `<a href="${escapeHtml(item.url)}" target="_blank" class="text-primary">🔗 ${t('link')}</a>` : ''}
              ${item.price ? `<span>💰 €${escapeHtml(item.price)}</span>` : ''}
            </div>
            
            ${!isOwner && item.status === 'R' && item.username ? `
              <p class="text-small" style="color: var(--color-warning);">
                ${t('reserved_by')} ${escapeHtml(item.username)}
              </p>
            ` : ''}
            
            ${!isOwner && item.status === 'S' && item.username ? `
              <p class="text-small" style="color: var(--color-success);">
                ${t('donated_by')} ${escapeHtml(item.username)}
              </p>
            ` : ''}
            
            ${isOwner && item.status === 'S' && item.username ? `
              <p class="text-small" style="color: var(--color-success);">
                ${t('donated_by')} ${escapeHtml(item.username)}
                ${item.givencomment ? `<br><em>"${escapeHtml(item.givencomment)}"</em>` : ''}
              </p>
            ` : ''}
          </div>
          
          <!-- Action Buttons -->
          <div class="flex flex-column gap-2">
            ${isOwner ? renderOwnerActions(item) : renderGuestActions(item, canInteract)}
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Get status badge HTML
 */
function getStatusBadge(status) {
  const badges = {
    'R': `<span class="badge badge-warning">${t('reserved')}</span>`,
    'S': `<span class="badge badge-secondary">${t('donated')}</span>`,
  };
  return badges[status] || '';
}

/**
 * Render owner action buttons
 */
function renderOwnerActions(item) {
  return `<button class="btn btn-sm btn-secondary" data-action="showEditItemModal" data-id="${item.id}" title="${t('edit')}">✏️ ${t('edit')}</button>`;
}

/**
 * Render guest action buttons
 */
function renderGuestActions(item, canInteract) {
  const currentUser = getUser();
  const isReservedByMe = item.status === 'R' && item.givenby === currentUser?.id;
  
  // If available, show Reserve and Donate buttons
  if (item.status === 'A') {
    return `
      <button class="btn btn-sm btn-warning" data-action="reserveItem" data-id="${item.id}" data-name="${escapeHtml(item.name)}">
        ${t('mark_as_reserved')}
      </button>
      <button class="btn btn-sm btn-success" data-action="donateItem" data-id="${item.id}" data-name="${escapeHtml(item.name)}">
        ${t('mark_as_donated')}
      </button>
    `;
  }
  
  // If reserved by me, show Donate and Take Back buttons
  if (isReservedByMe) {
    return `
      <button class="btn btn-sm btn-success" data-action="donateItem" data-id="${item.id}" data-name="${escapeHtml(item.name)}">
        ${t('mark_as_donated')}
      </button>
      <button class="btn btn-sm btn-secondary" data-action="takebackItem" data-id="${item.id}">
        ${t('unmark')}
      </button>
    `;
  }
  
  return '';
}

/**
 * Render empty items state
 */
function renderEmptyItemsState(isOwner) {
  return `
    <div class="empty-state">
      <div class="empty-state-icon">🎁</div>
      <h3 class="empty-state-title">${t('no_items_yet')}</h3>
      <p class="empty-state-description">
        ${isOwner ? t('add_first_item') : t('list_currently_empty')}
      </p>
    </div>
  `;
}

/**
 * Render Add Item Page
 */
function renderAddItemPage(listId) {
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="container" style="max-width: 600px;">
      <div class="mb-6">
        <a href="#/lists/${listId}" class="btn-text">${t('back_to_list')}</a>
      </div>
      
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">${t('add_new_item')}</h2>
        </div>
        
        <form id="addItemForm" data-list-id="${listId}">
          <div class="form-group">
            <label class="label" for="itemName">${t('item_name')} *</label>
            <input type="text" id="itemName" name="name" class="input" required placeholder="${t('enter_item_name')}" />
          </div>
          
          <div class="form-group">
            <label class="label" for="itemDescription">${t('description')}</label>
            <textarea id="itemDescription" name="description" class="textarea" placeholder="${t('enter_item_description')}"></textarea>
          </div>
          
          <div class="form-group">
            <label class="label" for="itemUrl">${t('url_link')}</label>
            <input type="url" id="itemUrl" name="url" class="input" maxlength="2048" placeholder="${t('enter_item_link')}" />
          </div>
          
          <div class="form-group">
            <label class="label" for="itemPrice">${t('price')}</label>
            <input type="number" id="itemPrice" name="price" class="input" step="0.01" min="0" placeholder="${t('enter_item_price')}" />
          </div>
          
          <div class="card-footer">
            <button type="button" class="btn btn-secondary" data-action="back">${t('cancel')}</button>
            <button type="submit" class="btn btn-primary">${t('add_item')}</button>
          </div>
        </form>
      </div>
    </div>
  `;
  
  document.getElementById('addItemForm').addEventListener('submit', handleAddItem);
  setupUrlAutoFormat('itemUrl');
}

/**
 * Handle add item
 */
async function handleAddItem(e) {
  e.preventDefault();
  
  const listId = e.target.dataset.listId;
  const formData = new FormData(e.target);
  const itemData = {
    name: formData.get('name').trim(),
    description: formData.get('description').trim(),
    url: formData.get('url').trim(),
    price: formData.get('price') || null,
  };
  
  const submitBtn = e.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.innerHTML = `<span class="loading-inline"></span> ${t('adding')}`;
  
  try {
    const response = await itemsAPI.add(listId, itemData);
    
    if (response.success) {
      ui.showToast(t('item_added'), 'success');
      window.location.hash = `#/lists/${listId}`;
    }
  } catch (error) {
    ui.showToast(error.message || t('failed_to_add_item'), 'error');
    submitBtn.disabled = false;
    submitBtn.textContent = t('add_item');
  }
}

/**
 * Show add item modal
 */
function showAddItemModal(listId) {
  const modal = document.getElementById('modalContainer');
  modal.innerHTML = `
    <div class="modal-overlay" data-action="closeModalOverlay">
      <div class="modal item-modal">
        <div class="modal-header">
          <h2>${t('add_new_item')}</h2>
          <button class="modal-close" data-action="closeModal">&times;</button>
        </div>
        
        <form id="addItemModalForm" data-list-id="${listId}">
          <div class="modal-body">
            <div class="form-group">
              <label class="label" for="itemName">${t('item_name_required')}</label>
              <input type="text" id="itemName" name="name" class="input" required placeholder="${t('item_name_placeholder')}" />
            </div>
            
            <div class="form-group">
              <label class="label" for="itemDescription">${t('description')}</label>
              <textarea id="itemDescription" name="description" class="textarea" placeholder="${t('description_placeholder')}"></textarea>
            </div>
            
            <div class="form-group">
              <label class="label" for="itemUrl">${t('url_link')}</label>
              <input type="url" id="itemUrl" name="url" class="input" maxlength="2048" placeholder="${t('url_placeholder')}" />
            </div>
            
            <div class="form-group">
              <label class="label" for="itemPrice">${t('price')}</label>
              <input type="number" id="itemPrice" name="price" class="input" step="0.01" min="0" placeholder="${t('price_placeholder')}" />
            </div>
          </div>
          
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-action="closeModal">${t('cancel')}</button>
            <button type="submit" class="btn btn-blue">${t('add')}</button>
          </div>
        </form>
      </div>
    </div>
  `;
  
  document.getElementById('addItemModalForm').addEventListener('submit', handleAddItemModal);
  setupUrlAutoFormat('itemUrl');
}

/**
 * Handle add item from modal
 */
async function handleAddItemModal(e) {
  e.preventDefault();
  
  const listId = e.target.dataset.listId;
  const formData = new FormData(e.target);
  const itemData = {
    name: formData.get('name').trim(),
    description: formData.get('description').trim(),
    url: formData.get('url').trim(),
    price: formData.get('price') || '',
  };
  
  const submitBtn = e.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.innerHTML = `<span class="loading-inline"></span> ${t('adding')}`;
  
  try {
    const response = await itemsAPI.add(listId, itemData);
    
    if (response.success) {
      ui.showToast(t('item_added'), 'success');
      closeModal();
      window.location.reload();
    }
  } catch (error) {
    ui.showToast(error.message || t('failed_to_add_item'), 'error');
    submitBtn.disabled = false;
    submitBtn.textContent = t('add_item');
  }
}

/**
 * Show edit item modal
 */
async function showEditItemModal(itemId) {
  // First, we need to get the item data
  // Since we don't have an API endpoint for a single item, we'll get it from the current page
  const listId = window.location.hash.match(/#\/lists\/(\d+)/)?.[1];
  if (!listId) return;
  
  try {
    // Own lists are needed for the "move to another list" dropdown; a failure
    // there must not block editing, so fall back to no dropdown.
    const [response, allLists] = await Promise.all([
      listsAPI.get(listId),
      listsAPI.getAll().catch(() => ({ myLists: [] }))
    ]);
    const item = response.items?.find(i => i.id === itemId);
    
    if (!item) {
      ui.showToast(t('item_not_found'), 'error');
      return;
    }
    
    const myLists = allLists?.myLists || [];
    const listSelector = myLists.length > 1 ? `
              <div class="form-group">
                <label class="label" for="editItemList">${t('in_list')}</label>
                <select id="editItemList" name="list" class="input">
                  ${myLists.map(l => `<option value="${l.id}" ${l.id === item.list ? 'selected' : ''}>${escapeHtml(l.name)}</option>`).join('')}
                </select>
              </div>
            ` : '';
    
    const modal = document.getElementById('modalContainer');
    modal.innerHTML = `
      <div class="modal-overlay" data-action="closeModalOverlay">
        <div class="modal item-modal">
          <div class="modal-header">
            <h2>${t('edit_item')}</h2>
            <button class="modal-close" data-action="closeModal">&times;</button>
          </div>
          
          <form id="editItemModalForm" data-item-id="${itemId}" data-list-id="${item.list}">
            <div class="modal-body">
              <div class="form-group">
                <label class="label" for="editItemName">${t('item_name')} *</label>
                <input type="text" id="editItemName" name="name" class="input" required value="${escapeHtml(item.name)}" />
              </div>
              
              <div class="form-group">
                <label class="label" for="editItemDescription">${t('description')}</label>
                <textarea id="editItemDescription" name="description" class="textarea">${escapeHtml(item.description || '')}</textarea>
              </div>
              
              <div class="form-group">
                <label class="label" for="editItemUrl">${t('url_link')}</label>
                <input type="url" id="editItemUrl" name="url" class="input" maxlength="2048" value="${escapeHtml(item.url || '')}" />
              </div>
              
              <div class="form-group">
                <label class="label" for="editItemPrice">${t('price')}</label>
                <input type="number" id="editItemPrice" name="price" class="input" step="0.01" min="0" value="${escapeHtml(item.price || '')}" />
              </div>
              ${listSelector}
            </div>
            
            <div class="modal-footer" style="display: flex; justify-content: space-between; align-items: center;">
              <button type="button" class="btn btn-danger" data-action="deleteItemFromModal" data-id="${itemId}" data-name="${escapeHtml(item.name)}">
                ${t('delete')}
              </button>
              <div style="display: flex; gap: var(--space-2);">
                <button type="button" class="btn btn-secondary" data-action="closeModal">${t('cancel')}</button>
                <button type="submit" class="btn btn-blue">${t('save')}</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    `;
    
    document.getElementById('editItemModalForm').addEventListener('submit', handleEditItemModal);
    setupUrlAutoFormat('editItemUrl');
  } catch (error) {
    ui.showToast(t('failed_to_load_item'), 'error');
  }
}

/**
 * Handle edit item from modal
 */
async function handleEditItemModal(e) {
  e.preventDefault();
  
  const itemId = e.target.dataset.itemId;
  const currentListId = e.target.dataset.listId;
  const formData = new FormData(e.target);
  const itemData = {
    name: formData.get('name').trim(),
    description: formData.get('description').trim(),
    url: formData.get('url').trim(),
    price: formData.get('price') || '',
  };
  
  // The list dropdown is only present when the user owns more than one list
  const listSelect = e.target.querySelector('select[name="list"]');
  const targetListId = listSelect ? listSelect.value : currentListId;
  const targetListName = listSelect ? listSelect.selectedOptions[0]?.textContent.trim() : '';
  const isMove = targetListId !== currentListId;
  if (isMove) {
    itemData.list = targetListId;
  }
  
  const submitBtn = e.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.innerHTML = `<span class="loading-inline"></span> ${t('saving')}`;
  
  try {
    const response = await itemsAPI.update(itemId, itemData);
    
    if (response.success) {
      closeModal();
      
      if (isMove) {
        ui.showToast(t('item_moved_to_list', { name: targetListName }), 'success');
        window.location.hash = `#/lists/${targetListId}`;
      } else {
        ui.showToast(t('item_updated'), 'success');
        window.location.reload();
      }
    }
  } catch (error) {
    ui.showToast(error.message || t('failed_to_add_item'), 'error');
    submitBtn.disabled = false;
    submitBtn.textContent = t('save');
  }
}

/**
 * Delete item from modal
 */
async function deleteItemFromModal(itemId, itemName) {
  if (!confirm(t('delete_item_confirm_text').replace('{name}', itemName))) {
    return;
  }
  
  try {
    const response = await itemsAPI.delete(itemId);
    
    if (response.success) {
      ui.showToast(t('item_deleted_successfully'), 'success');
      closeModal();
      window.location.reload();
    }
  } catch (error) {
    ui.showToast(error.message || t('failed_to_delete_item'), 'error');
  }
}

/**
 * Donate item modal
 */
function donateItem(itemId, itemName) {
  const modal = document.getElementById('modalContainer');
  modal.innerHTML = `
    <div class="modal-overlay" data-action="closeModalOverlay">
      <div class="modal">
        <div class="modal-header">
          <h2>${t('donate_item_title')}</h2>
          <button class="modal-close" data-action="closeModal">&times;</button>
        </div>
        
        <form id="donateItemForm" data-item-id="${itemId}">
          <div class="modal-body">
            <p class="mb-4">${t('donate_item_message').replace('{name}', escapeHtml(itemName))}</p>
            
            <div class="form-group">
              <label class="label" for="donateShowFrom">${t('show_from_optional')}</label>
              <input type="date" id="donateShowFrom" name="showfrom" class="input" />
              <p class="text-small text-muted" style="margin-top: var(--space-1);">${t('show_from_reveal_hint')}</p>
            </div>
            
            <div class="form-group mb-0">
              <label class="label" for="donateComment">${t('comment_optional')}</label>
              <textarea id="donateComment" name="comment" class="textarea" placeholder="${t('leave_message_placeholder')}"></textarea>
            </div>
          </div>
          
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-action="closeModal">${t('cancel')}</button>
            <button type="submit" class="btn btn-success">${t('mark_as_donated')}</button>
          </div>
        </form>
      </div>
    </div>
  `;
  
  document.getElementById('donateItemForm').addEventListener('submit', handleDonateItem);
}

/**
 * Handle donate item
 */
async function handleDonateItem(e) {
  e.preventDefault();
  
  const itemId = e.target.dataset.itemId;
  const formData = new FormData(e.target);
  const showfrom = formData.get('showfrom');
  const comment = formData.get('comment');
  
  const data = {
    comment: comment || '',
    showfrom: showfrom || null
  };
  
  const submitBtn = e.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.innerHTML = `<span class="loading-inline"></span> ${t('processing')}`;
  
  try {
    const response = await itemsAPI.donate(itemId, data);
    
    if (response.success) {
      ui.showToast(t('item_donated_success'), 'success');
      closeModal();
      window.location.reload();
    }
  } catch (error) {
    ui.showToast(error.message || t('failed_to_donate_item'), 'error');
    submitBtn.disabled = false;
    submitBtn.textContent = t('confirm_donation');
  }
}

/**
 * Reserve item modal
 */
function reserveItem(itemId, itemName) {
  const modal = document.getElementById('modalContainer');
  modal.innerHTML = `
    <div class="modal-overlay" data-action="closeModalOverlay">
      <div class="modal">
        <div class="modal-header">
          <h2>${t('reserve_item_title')}</h2>
          <button class="modal-close" data-action="closeModal">&times;</button>
        </div>
        
        <form id="reserveItemForm" data-item-id="${itemId}">
          <div class="modal-body">
            <p class="mb-4">${t('reserve_item_message').replace('{name}', escapeHtml(itemName))}</p>
            <p class="text-small text-muted mb-4">${t('reserve_item_hint')}</p>
            
            <p class="text-small mb-0" style="color: var(--color-warning);">
              ${t('reserve_owner_never_sees')}
            </p>
          </div>
          
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-action="closeModal">${t('cancel')}</button>
            <button type="submit" class="btn btn-warning">${t('mark_as_reserved')}</button>
          </div>
        </form>
      </div>
    </div>
  `;
  
  document.getElementById('reserveItemForm').addEventListener('submit', handleReserveItem);
}

/**
 * Handle reserve item
 */
async function handleReserveItem(e) {
  e.preventDefault();
  
  const itemId = e.target.dataset.itemId;
  
  const submitBtn = e.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.innerHTML = `<span class="loading-inline"></span> ${t('processing')}`;
  
  try {
    const response = await itemsAPI.reserve(itemId);
    
    if (response.success) {
      ui.showToast(t('item_reserved_success'), 'success');
      closeModal();
      window.location.reload();
    }
  } catch (error) {
    ui.showToast(error.message || t('failed_to_reserve_item'), 'error');
    submitBtn.disabled = false;
    submitBtn.textContent = t('reserve_item_button');
  }
}

/**
 * Take back item (undo reserve/donate)
 */
async function takebackItem(itemId) {
  if (!confirm(t('takeback_reservation_confirm'))) {
    return;
  }
  
  try {
    const response = await itemsAPI.takeback(itemId);
    
    if (response.success) {
      ui.showToast(t('reservation_taken_back'), 'success');
      window.location.reload();
    }
  } catch (error) {
    ui.showToast(error.message || t('failed_to_takeback'), 'error');
  }
}

/**
 * Render Search Page
 */
async function renderSearchPage() {
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="container" style="max-width: 800px;">
      <div class="flex justify-between items-center mb-6">
        <h1 style="font-size: var(--text-3xl); font-weight: var(--font-bold); margin-bottom: 0;">
          ${t('search_title')}
        </h1>
        <button class="btn btn-secondary btn-sm mobile-only" data-action="back">${t('cancel')}</button>
      </div>
      
      <div class="card mb-6">
        <form id="searchForm">
          <div class="flex gap-3">
            <input 
              type="text" 
              id="searchQuery" 
              name="query" 
              class="input" 
              placeholder="${t('search_users_lists_placeholder')}" 
              required
              style="flex: 1;"
            />
            <button type="submit" class="btn btn-primary">${t('search')}</button>
          </div>
        </form>
      </div>
      
      <div id="searchResults"></div>
    </div>
  `;
  
  document.getElementById('searchForm').addEventListener('submit', handleSearch);
}

/**
 * Handle search
 */
async function handleSearch(e) {
  e.preventDefault();
  
  const query = document.getElementById('searchQuery').value.trim();
  const resultsContainer = document.getElementById('searchResults');
  
  if (query.length < 2) {
    resultsContainer.innerHTML = `<p class="text-muted">${t('enter_at_least_2_chars')}</p>`;
    return;
  }
  
  resultsContainer.innerHTML = '<div class="loading-screen"><div class="spinner"></div></div>';
  
  try {
    const response = await shareAPI.search(query);
    
    if (!response.success) {
      throw new Error(response.error);
    }
    
    const { users, lists } = response;
    
    // Group lists by user
    const grouped = {};
    
    // Add users with their lists
    lists.forEach(list => {
      const userName = list.username || 'Unknown';
      const userId = list.userId;
      
      if (!grouped[userId]) {
        grouped[userId] = {
          name: userName,
          lists: []
        };
      }
      grouped[userId].lists.push(list);
    });
    
    // Add users without lists (only if they match the search but have no public lists shown)
    users.forEach(user => {
      if (!grouped[user.id]) {
        grouped[user.id] = {
          name: user.name,
          username: user.username,
          lists: []
        };
      } else {
        // Add username info if not already there
        grouped[user.id].username = user.username;
      }
    });
    
    const hasResults = Object.keys(grouped).length > 0;
    
    resultsContainer.innerHTML = hasResults ? `
      <h2 style="font-size: var(--text-3xl); font-weight: var(--font-bold); color: #E85D4A; margin-bottom: var(--space-6);">
        ${t('searched_for')}: ${escapeHtml(query)}
      </h2>
      <p class="text-muted mb-4">${t('click_to_follow_hint')}</p>
      <div class="grid grid-cols-1" style="gap: var(--space-6);">
        ${Object.entries(grouped).map(([userId, userData]) => `
          <div>
            <div style="font-size: var(--text-lg); font-weight: var(--font-semibold); margin-bottom: var(--space-3);">
              ${escapeHtml(userData.name)}
            </div>
            ${userData.lists.length > 0 ? `
              <div style="display: flex; flex-wrap: wrap; gap: var(--space-2); margin-left: var(--space-4);">
                ${userData.lists.map(list => `
                  <button class="btn btn-secondary btn-sm" data-action="followListFromSearch" data-id="${list.id}" style="display: inline-flex; align-items: center; gap: var(--space-1);">
                    <span style="font-size: 1.2em;">+</span> ${escapeHtml(list.name)}
                  </button>
                `).join('')}
              </div>
            ` : `
              <p class="text-muted" style="margin-left: var(--space-4);">${t('no_public_lists')}</p>
            `}
          </div>
        `).join('')}
      </div>
    ` : `
      <div class="empty-state">
        <div class="empty-state-icon">🔍</div>
        <h3 class="empty-state-title">${t('no_results_found')}</h3>
        <p class="empty-state-description">${t('try_different_search')}</p>
      </div>
    `;
  } catch (error) {
    resultsContainer.innerHTML = `<p class="text-danger">${error.message}</p>`;
  }
}

/**
 * Follow list from search
 */
async function followListFromSearch(listId) {
  try {
    const response = await listsAPI.follow(listId);
    
    if (response.success) {
      ui.showToast(t('now_following_list'), 'success');
      // Refresh sidebar to show the newly followed list
      await loadSidebar();
    }
  } catch (error) {
    ui.showToast(error.message || t('failed_to_follow_list'), 'error');
  }
}

/**
 * Initialize drag and drop for reordering items
 */
let draggedElement = null;
let draggedOverElement = null;
let touchStartY = 0;
let touchCurrentY = 0;
let placeholder = null;

function initializeDragAndDrop() {
  const itemCards = document.querySelectorAll('.item-card[data-item-id]');
  
  itemCards.forEach(card => {
    const dragHandle = card.querySelector('.drag-handle');
    if (!dragHandle) return;
    
    // Desktop drag and drop - handle initiates, card moves
    dragHandle.addEventListener('dragstart', handleDragStart);
    card.addEventListener('dragover', handleDragOver);
    card.addEventListener('drop', handleDrop);
    card.addEventListener('dragend', handleDragEnd);
    card.addEventListener('dragenter', handleDragEnter);
    card.addEventListener('dragleave', handleDragLeave);
    
    // Mobile touch events - only on drag handle
    dragHandle.addEventListener('touchstart', handleTouchStart, { passive: false });
    dragHandle.addEventListener('touchmove', handleTouchMove, { passive: false });
    dragHandle.addEventListener('touchend', handleTouchEnd);
  });
}

function handleDragStart(e) {
  // Get the parent card element
  draggedElement = e.target.closest('.item-card');
  draggedElement.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/html', draggedElement.innerHTML);
  
  // Set the drag image to the entire card, positioned at the handle
  // Calculate offset from click position on handle to card edge
  const cardRect = draggedElement.getBoundingClientRect();
  const offsetX = e.clientX - cardRect.left;
  const offsetY = e.clientY - cardRect.top;
  
  e.dataTransfer.setDragImage(draggedElement, offsetX, offsetY);
}

function handleDragOver(e) {
  if (e.preventDefault) {
    e.preventDefault();
  }
  e.dataTransfer.dropEffect = 'move';
  
  // Get the card element (in case we're over a child element)
  const targetCard = e.currentTarget;
  
  // Add visual feedback if we're over a different card
  if (targetCard !== draggedElement && !targetCard.classList.contains('drag-over')) {
    // Remove drag-over from all other cards
    document.querySelectorAll('.item-card.drag-over').forEach(card => {
      card.classList.remove('drag-over');
    });
    targetCard.classList.add('drag-over');
    draggedOverElement = targetCard;
  }
  
  return false;
}

function handleDragEnter(e) {
  // Prevent event from bubbling to avoid flickering on child elements
  e.preventDefault();
}

function handleDragLeave(e) {
  // Only remove drag-over if we're actually leaving the card (not just entering a child)
  const relatedTarget = e.relatedTarget;
  if (!e.currentTarget.contains(relatedTarget)) {
    e.currentTarget.classList.remove('drag-over');
  }
}

function handleDrop(e) {
  if (e.stopPropagation) {
    e.stopPropagation();
  }
  
  const target = e.currentTarget;
  
  if (draggedElement !== target) {
    // Get the container
    const container = document.getElementById('itemsContainer');
    const items = Array.from(container.querySelectorAll('.item-card'));
    
    const draggedIndex = items.indexOf(draggedElement);
    const targetIndex = items.indexOf(target);
    
    // Reorder in DOM
    if (draggedIndex < targetIndex) {
      target.parentNode.insertBefore(draggedElement, target.nextSibling);
    } else {
      target.parentNode.insertBefore(draggedElement, target);
    }
    
    // Update priorities
    updateItemPriorities();
  }
  
  return false;
}

function handleDragEnd(e) {
  e.currentTarget.classList.remove('dragging');
  
  // Remove all drag-over classes
  const items = document.querySelectorAll('.item-card');
  items.forEach(item => {
    item.classList.remove('drag-over');
  });
  
  draggedElement = null;
  draggedOverElement = null;
}

/**
 * Touch event handlers for mobile
 */
function handleTouchStart(e) {
  // Touch started on drag handle - get the parent card
  draggedElement = e.target.closest('.item-card');
  if (!draggedElement) return;
  
  touchStartY = e.touches[0].clientY;
  
  draggedElement.classList.add('dragging');
  
  // Create a placeholder
  placeholder = document.createElement('div');
  placeholder.className = 'drag-placeholder';
  placeholder.style.height = draggedElement.offsetHeight + 'px';
}

function handleTouchMove(e) {
  e.preventDefault();
  
  if (!draggedElement) return;
  
  touchCurrentY = e.touches[0].clientY;
  const deltaY = touchCurrentY - touchStartY;
  
  // Move the element visually
  draggedElement.style.transform = `translateY(${deltaY}px)`;
  draggedElement.style.zIndex = '1000';
  
  // Find element under touch point
  const touchX = e.touches[0].clientX;
  const touchY = e.touches[0].clientY;
  
  // Temporarily hide the dragged element to get the element underneath
  draggedElement.style.visibility = 'hidden';
  const elementBelow = document.elementFromPoint(touchX, touchY);
  draggedElement.style.visibility = 'visible';
  
  // Find the card element
  const cardBelow = elementBelow?.closest('.item-card');
  
  if (cardBelow && cardBelow !== draggedElement) {
    // Remove previous highlights
    document.querySelectorAll('.item-card').forEach(card => {
      card.classList.remove('drag-over');
    });
    
    cardBelow.classList.add('drag-over');
    
    // Reorder in DOM
    const container = document.getElementById('itemsContainer');
    const items = Array.from(container.querySelectorAll('.item-card'));
    const draggedIndex = items.indexOf(draggedElement);
    const targetIndex = items.indexOf(cardBelow);
    
    if (draggedIndex < targetIndex) {
      cardBelow.parentNode.insertBefore(draggedElement, cardBelow.nextSibling);
    } else {
      cardBelow.parentNode.insertBefore(draggedElement, cardBelow);
    }
    
    // Reset position for new placement
    touchStartY = touchCurrentY;
    draggedElement.style.transform = '';
  }
}

function handleTouchEnd(e) {
  if (!draggedElement) return;
  
  // Reset styles
  draggedElement.style.transform = '';
  draggedElement.style.zIndex = '';
  draggedElement.classList.remove('dragging');
  
  // Remove all drag-over classes
  document.querySelectorAll('.item-card').forEach(card => {
    card.classList.remove('drag-over');
  });
  
  // Remove placeholder if exists
  if (placeholder && placeholder.parentNode) {
    placeholder.parentNode.removeChild(placeholder);
  }
  
  // Update priorities
  updateItemPriorities();
  
  draggedElement = null;
  placeholder = null;
}

/**
 * Update priorities after reordering
 */
async function updateItemPriorities() {
  const container = document.getElementById('itemsContainer');
  const items = Array.from(container.querySelectorAll('.item-card'));
  
  // Get list ID from URL
  const listId = window.location.hash.match(/#\/lists\/(\d+)/)?.[1];
  if (!listId) {
    ui.showToast(t('list_id_not_found'), 'error');
    return;
  }
  
  // Get item IDs in current order (top to bottom)
  const itemIds = items.map(item => parseInt(item.dataset.itemId));
  
  // Send batch update to backend
  try {
    await itemsAPI.reorder(listId, itemIds);
    
    // Update data attributes for visual consistency
    items.forEach((item, index) => {
      item.dataset.itemPriority = 100 - index;
    });
    
    ui.showToast(t('order_updated'), 'success');
  } catch (error) {
    ui.showToast(t('failed_to_update_order'), 'error');
    console.error('Update priorities error:', error);
  }
}

/**
 * Handle Shared List Page (requires authentication)
 * Follows the list via share link, then redirects to view it
 */
async function renderSharedListPage(encodedId) {
  ui.showLoading('Processing share link...');
  
  try {
    // Follow the list using the share endpoint (works for both public and private lists)
    let followed = false;
    let listId = null;
    
    try {
      const followResponse = await shareAPI.followFromShare(encodedId);
      if (followResponse.success) {
        followed = true;
        listId = followResponse.listId;
        ui.showToast(t('now_following_list'), 'success');
      }
    } catch (error) {
      // If follow fails, still try to decode and navigate (might already be following)
      console.log('Follow result:', error.message);
      listId = decodeShareId(parseInt(encodedId));
    }
    
    // Reload sidebar to show the newly followed list
    if (followed) {
      await loadSidebar();
    }
    
    // Hide loading screen
    const mainContent = document.getElementById('mainContent');
    if (mainContent) {
      mainContent.innerHTML = '';
    }
    
    // Small delay to ensure toast is visible before redirect
    setTimeout(() => {
      window.location.hash = `#/lists/${listId}`;
    }, followed ? 800 : 0);
  } catch (error) {
    ui.showError(error.message || 'Failed to process share link');
  }
}

/**
 * Decode share ID (must match backend implementation)
 */
function decodeShareId(encodedId) {
  return Math.floor((((encodedId - 19) / 97) - 17) / 97);
}
