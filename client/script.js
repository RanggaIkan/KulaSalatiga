// client/script.js
import {
  DESTINATIONS,
  escapeHTML,
  filterDestinations,
  buildMultimodalHistoryTurn,
} from './destinations.js';

const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const sendBtn = document.getElementById('send-btn');
const cancelBtn = document.getElementById('cancel-btn');
const quickChips = document.querySelectorAll('.quick-chip');
const resetChatBtn = document.getElementById('reset-chat-btn');

// Selector Input Multimodal (Gambar, Dokumen, Audio)
const imageInput = document.getElementById('image-input');
const docInput = document.getElementById('document-input');
const audioInput = document.getElementById('audio-input');
const mediaToggleBtn = document.getElementById('media-toggle-btn');
const mobileMediaTray = document.getElementById('mobile-media-tray');

// Selector Preview Bar Universal
const filePreviewContainer = document.getElementById('file-preview-container');
const filePreviewIcon = document.getElementById('file-preview-icon');
const fileNameElem = document.getElementById('file-name');
const fileTypeBadge = document.getElementById('file-type-badge');
const removeFileBtn = document.getElementById('remove-file-btn');

// Selector Katalog, Filter & Modal (Halaman salatiga.html)
const destinasiGrid = document.getElementById('destinasi-grid');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search-btn');
const resetFilterBtn = document.getElementById('reset-filter-btn');
const navAskBtn = document.getElementById('nav-ask-btn');
const chatWidget = document.getElementById('chat-widget');
const chatToggleBtn = document.getElementById('chat-toggle-btn');
const widgetCloseBtn = document.getElementById('widget-close-btn');

// Modal Detail Destinasi
const spotDetailModal = document.getElementById('spot-detail-modal');
const modalCloseBtn = document.getElementById('modal-close-btn');
const modalImage = document.getElementById('modal-image');
const modalBadge = document.getElementById('modal-badge');
const modalTitle = document.getElementById('modal-title');
const modalDescription = document.getElementById('modal-description');
const modalHours = document.getElementById('modal-hours');
const modalPrice = document.getElementById('modal-price');
const modalBestTime = document.getElementById('modal-best-time');
const modalLocation = document.getElementById('modal-location');
const modalMapsLink = document.getElementById('modal-maps-link');
const modalAskBtn = document.getElementById('modal-ask-btn');

const isLightChatTheme = document.body?.dataset?.chatTheme === 'light';

let conversationHistory = [];
let activeFile = null;
let activeFileType = null; // 'image' | 'document' | 'audio'
let activeCategory = 'all';
let searchQuery = '';
let activeAbortController = null;
let lastFailedSubmission = null;
const trackedObjectURLs = new Set();

function revokeTrackedURL(url) {
  if (!url) return;
  URL.revokeObjectURL(url);
  trackedObjectURLs.delete(url);
}

function revokeAllObjectURLs() {
  for (const url of trackedObjectURLs) {
    URL.revokeObjectURL(url);
  }
  trackedObjectURLs.clear();
}

function renderSafeMarkdown(markdownText) {
  const rawHtml =
    typeof window !== 'undefined' && window.marked && typeof window.marked.parse === 'function'
      ? window.marked.parse(String(markdownText || ''))
      : escapeHTML(String(markdownText || ''));

  if (typeof window !== 'undefined' && window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') {
    return window.DOMPurify.sanitize(rawHtml, { USE_PROFILES: { html: true } });
  }
  return escapeHTML(String(markdownText || ''));
}

function initAmbientVideo() {
  const video = document.getElementById('ambient-bg-video');
  if (!video) return;

  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const saveData = Boolean(conn && conn.saveData === true);
  const slowNetwork = Boolean(conn && ['slow-2g', '2g'].includes(conn.effectiveType));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (saveData || slowNetwork || reduceMotion) {
    video.classList.add('ambient-poster-mode');
    return;
  }

  const src = video.dataset.videoSrc;
  if (src && !video.getAttribute('src')) {
    video.preload = 'metadata';
    video.src = src;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  }
}

function buildInitialWelcomeHTML() {
  if (isLightChatTheme) {
    return `
      <div class="flex items-start gap-2.5 message-bot">
        <div class="w-8 h-8 rounded-full bg-[#1b4332] text-white flex items-center justify-center text-sm shrink-0 shadow-sm border border-[#d4a373]">
          🌿
        </div>
        <div class="bg-white border border-[#d4a373]/60 text-[#2b2d42] p-4 rounded-2xl rounded-tl-sm max-w-[86%] sm:max-w-[78%] shadow-sm text-xs sm:text-sm leading-relaxed">
          <p class="font-bold text-[#1b4332] font-heritage mb-1.5 text-sm">
            Sugeng rawuh! Sesi Anyar Dipunwiwiti 🏛️
          </p>
          Riwayat obrolan wis diresiki. Monggo badhe tanglet napa malih seputar wisata, kuliner legendaris, utawa <i>hidden gems</i> ing Salatiga? 🌿
        </div>
      </div>
    `;
  }

  return `
    <div class="flex items-start gap-2 message-bot">
      <div class="w-7 h-7 rounded-full bg-[#1b4332] text-white flex items-center justify-center text-xs shrink-0 shadow-sm border border-[#d4a373]">🌿</div>
      <div class="bg-[#0d2818] border border-[#d4a373]/50 text-[#faedcd] p-3 sm:p-3.5 rounded-2xl rounded-tl-sm max-w-[85%] shadow-sm text-xs leading-relaxed">
        Sugeng rawuh! Sesi Anyar Dipunwiwiti 🌿. Monggo badhe tanglet napa malih soal Salatiga?
      </div>
    </div>
  `;
}

function smoothScrollToBottom() {
  if (chatBox) {
    chatBox.scrollTo({
      top: chatBox.scrollHeight,
      behavior: 'smooth',
    });
  }
}

function setRequestInFlight(inFlight) {
  if (sendBtn) {
    sendBtn.disabled = inFlight;
    sendBtn.classList.toggle('hidden', inFlight);
  }
  if (cancelBtn) {
    cancelBtn.classList.toggle('hidden', !inFlight);
  }
}

function resetConversation() {
  if (confirm('Mulai sesi obrolan baru lan resiki riwayat chat?')) {
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
    conversationHistory = [];
    lastFailedSubmission = null;
    revokeAllObjectURLs();
    if (chatBox) chatBox.innerHTML = buildInitialWelcomeHTML();
    if (removeFileBtn) removeFileBtn.click();
    if (userInput) {
      userInput.value = '';
      userInput.focus();
    }
    setRequestInFlight(false);
  }
}

if (resetChatBtn) {
  resetChatBtn.addEventListener('click', resetConversation);
}

// Toggle tray lampiran di HP (chat.html)
if (mediaToggleBtn && mobileMediaTray) {
  mediaToggleBtn.addEventListener('click', () => {
    const isHidden = mobileMediaTray.classList.toggle('hidden');
    mediaToggleBtn.setAttribute('aria-expanded', String(!isHidden));
  });
}

// Universal Preview Handler (Foto, PDF, & Audio)
function handleFileSelect(file, type, icon, badgeText) {
  if (!file) return;
  activeFile = file;
  activeFileType = type;
  if (fileNameElem) fileNameElem.textContent = file.name;
  if (filePreviewIcon) filePreviewIcon.textContent = icon;
  if (fileTypeBadge) fileTypeBadge.textContent = badgeText;
  if (filePreviewContainer) filePreviewContainer.classList.remove('hidden');
  if (mobileMediaTray) mobileMediaTray.classList.add('hidden');
  if (mediaToggleBtn) mediaToggleBtn.setAttribute('aria-expanded', 'false');
}

if (imageInput) {
  imageInput.addEventListener('change', (e) => {
    handleFileSelect(e.target.files[0], 'image', '📸', 'Foto siap dianalisis');
  });
}
if (docInput) {
  docInput.addEventListener('change', (e) => {
    handleFileSelect(e.target.files[0], 'document', '📄', 'Dokumen siap diringkas');
  });
}
if (audioInput) {
  audioInput.addEventListener('change', (e) => {
    handleFileSelect(e.target.files[0], 'audio', '🎙️', 'Audio siap ditranskrip');
  });
}

if (removeFileBtn) {
  removeFileBtn.addEventListener('click', () => {
    activeFile = null;
    activeFileType = null;
    if (imageInput) imageInput.value = '';
    if (docInput) docInput.value = '';
    if (audioInput) audioInput.value = '';
    if (filePreviewContainer) filePreviewContainer.classList.add('hidden');
  });
}

// Fungsi Menampilkan Pesan ke UI (Bebas XSS & Spasi Berlebih)
function appendMessage(role, content = '', filePreviewData = null) {
  if (!chatBox) return null;

  const container = document.createElement('div');
  container.className =
    role === 'user' ? 'flex justify-end message-user' : 'flex items-start gap-2 message-bot';

  if (role === 'user') {
    const bubble = document.createElement('div');
    bubble.className =
      'bg-gradient-to-r from-[#1b4332] to-[#2d6a4f] text-[#fdf8f0] p-3 px-3.5 rounded-2xl rounded-tr-sm max-w-[85%] shadow-sm text-xs sm:text-sm leading-relaxed border border-[#d4a373]/30';

    if (filePreviewData) {
      if (filePreviewData.type === 'image' && filePreviewData.url) {
        const img = document.createElement('img');
        img.src = filePreviewData.url;
        img.alt = filePreviewData.name || 'Lampiran gambar';
        img.className = 'w-48 h-32 object-cover rounded-xl mb-2 border border-[#d4a373]/40 shadow-sm';
        img.addEventListener('load', () => revokeTrackedURL(filePreviewData.url), { once: true });
        img.addEventListener('error', () => revokeTrackedURL(filePreviewData.url), { once: true });
        bubble.appendChild(img);
      } else {
        const badge = document.createElement('div');
        badge.className =
          'bg-black/20 border border-[#d4a373]/40 px-3 py-1.5 rounded-xl text-xs mb-2 inline-flex items-center gap-2';

        const iconSpan = document.createElement('span');
        iconSpan.textContent = filePreviewData.type === 'document' ? '📄' : '🎙️';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'font-bold truncate max-w-[180px]';
        nameSpan.textContent = filePreviewData.name || 'lampiran';

        badge.appendChild(iconSpan);
        badge.appendChild(nameSpan);
        bubble.appendChild(badge);
      }
    }

    const textNode = document.createElement('div');
    textNode.className = 'whitespace-pre-wrap break-words';
    textNode.textContent = content;
    bubble.appendChild(textNode);

    container.appendChild(bubble);
  } else {
    const avatar = document.createElement('div');
    avatar.className =
      'w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#1b4332] text-white flex items-center justify-center text-xs sm:text-sm shrink-0 shadow-sm border border-[#d4a373]';
    avatar.textContent = '🌿';

    const botContent = document.createElement('div');
    botContent.className = isLightChatTheme
      ? 'bot-content chat-page-bot bg-white border border-[#d4a373]/60 text-[#2b2d42] p-3.5 sm:p-4 rounded-2xl rounded-tl-sm max-w-[85%] shadow-sm text-xs sm:text-sm leading-relaxed'
      : 'bot-content bg-[#0d2818] border border-[#d4a373]/50 text-[#faedcd] p-3 px-3.5 rounded-2xl rounded-tl-sm max-w-[85%] shadow-sm text-xs sm:text-sm leading-relaxed';

    if (typeof content === 'string') {
      botContent.innerHTML = content;
    }

    container.appendChild(avatar);
    container.appendChild(botContent);
  }

  chatBox.appendChild(container);
  smoothScrollToBottom();
  return container;
}

function createThinkingHTML() {
  return `
    <div class="flex flex-col gap-1.5 py-0.5">
      <div class="flex items-center gap-1.5">
        <span class="w-2 h-2 rounded-full bg-[#d4a373] animate-bounce"></span>
        <span class="w-2 h-2 rounded-full bg-[#d4a373] animate-bounce [animation-delay:0.15s]"></span>
        <span class="w-2 h-2 rounded-full bg-[#d4a373] animate-bounce [animation-delay:0.3s]"></span>
      </div>
      <p class="slow-status-msg hidden text-[11px] italic ${isLightChatTheme ? 'text-[#8c5835]' : 'text-[#faedcd]/80'}">
        Sekedhap nggih lur, Sobat Salatiga lagi nyiapke rekomendasi paling pas...
      </p>
    </div>
  `;
}

function renderFriendlyError(targetElement, errorMessage, failedSubmission) {
  let humanError =
    'Waduh, server lagi rehat utawa durung jalan lur! Pastike backend aktif ya.';

  const lower = String(errorMessage || '').toLowerCase();
  if (lower.includes('429') || lower.includes('quota')) {
    humanError =
      'Kuota request AI lagi padet sedhela lur. Enteni sakmenit banjur jajal maneh ya!';
  } else if (lower.includes('api_key') || lower.includes('konfigurasi')) {
    humanError = 'Konfigurasi API Key durung bener ing server.';
  } else if (lower.includes('timeout') || lower.includes('kesuwen')) {
    humanError = 'Respon AI kesuwen (timeout) lur. Monggo coba maneh sedhela ya!';
  } else if (lower.includes('jinis file') || lower.includes('terlalu besar')) {
    humanError = errorMessage;
  }

  const cardBg = isLightChatTheme
    ? 'bg-rose-50 border border-rose-300 text-[#2b2d42]'
    : 'bg-[#bc4749]/20 border border-[#bc4749]/60 text-[#faedcd]';
  const titleTone = isLightChatTheme ? 'text-[#bc4749]' : 'text-[#f4a261]';
  const bodyTone = isLightChatTheme ? 'text-[#2b2d42]/85' : 'text-[#faedcd]/90';
  const codeTone = isLightChatTheme ? 'text-[#2b2d42]/55' : 'text-[#faedcd]/55';

  targetElement.innerHTML = `
    <div class="${cardBg} rounded-2xl p-3 text-xs">
      <div class="flex items-center gap-1.5 font-bold ${titleTone} mb-1">
        <span>⚠️</span>
        <span>Nyuwun Sewu, Ana Kendhala Sistem</span>
      </div>
      <p class="text-[11px] leading-relaxed ${bodyTone}">${escapeHTML(humanError)}</p>
      <div class="mt-2.5 pt-2 border-t border-[#bc4749]/30 flex items-center justify-between gap-2">
        <span class="text-[10px] ${codeTone} font-mono truncate">${escapeHTML(String(errorMessage || '').substring(0, 48))}</span>
      </div>
    </div>
  `;

  if (failedSubmission && (failedSubmission.text || failedSubmission.file)) {
    lastFailedSubmission = failedSubmission;
    const footer = targetElement.querySelector('.border-t');
    if (footer) {
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className =
        'shrink-0 bg-[#bc4749] hover:bg-[#a7383a] text-white text-[10px] font-bold px-2.5 py-1 rounded-lg transition-all shadow-sm';
      retryBtn.textContent = 'Coba Maneh ↻';
      retryBtn.addEventListener('click', () => {
        if (!lastFailedSubmission) return;
        const { text: retryText, file: retryFile, fileType: retryType } = lastFailedSubmission;
        if (retryFile && retryType) {
          activeFile = retryFile;
          activeFileType = retryType;
        }
        if (userInput && chatForm) {
          userInput.value = retryText || '';
          chatForm.dispatchEvent(new Event('submit'));
        }
      });
      footer.appendChild(retryBtn);
    }
  }
}

if (cancelBtn) {
  cancelBtn.addEventListener('click', () => {
    if (activeAbortController) {
      activeAbortController.abort();
    }
  });
}

// Form Submit Handler
if (chatForm) {
  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = userInput ? userInput.value.trim() : '';
    const currentFile = activeFile;
    const currentType = activeFileType;

    if (!text && !currentFile) return;

    let fileData = null;
    if (currentFile) {
      let previewUrl = null;
      if (currentType === 'image') {
        previewUrl = URL.createObjectURL(currentFile);
        trackedObjectURLs.add(previewUrl);
      }
      fileData = {
        name: currentFile.name,
        type: currentType,
        url: previewUrl,
      };
    }

    appendMessage('user', text || `(Ngirim ${currentType} kanggo diproses...)`, fileData);

    if (userInput) userInput.value = '';
    if (removeFileBtn) removeFileBtn.click();
    setRequestInFlight(true);

    const thinkingElem = appendMessage('bot', createThinkingHTML());
    const botTarget = thinkingElem ? thinkingElem.querySelector('.bot-content') : null;
    const slowStatusElem = thinkingElem ? thinkingElem.querySelector('.slow-status-msg') : null;

    const slowTimer = setTimeout(() => {
      if (slowStatusElem) {
        slowStatusElem.classList.remove('hidden');
        smoothScrollToBottom();
      }
    }, 4000);

    const controller = new AbortController();
    activeAbortController = controller;

    try {
      let response;

      if (currentFile) {
        const formData = new FormData();
        formData.append(currentType, currentFile);
        formData.append('prompt', text || '');

        let endpoint = '/generate-from-image';
        if (currentType === 'document') endpoint = '/generate-from-document';
        if (currentType === 'audio') endpoint = '/generate-from-audio';

        response = await fetch(endpoint, {
          method: 'POST',
          body: formData,
          signal: controller.signal,
        });
      } else {
        conversationHistory.push({ role: 'user', text });

        response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conversation: conversationHistory }),
          signal: controller.signal,
        });
      }

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || errData.message || `Server error: ${response.status}`);
      }

      const data = await response.json();

      if (data.result && botTarget) {
        botTarget.innerHTML = renderSafeMarkdown(data.result);
        botTarget.classList.add('bot-answer-reveal');

        if (currentFile) {
          conversationHistory.push({
            role: 'user',
            text: buildMultimodalHistoryTurn(currentType, currentFile.name, text),
          });
        }
        conversationHistory.push({ role: 'model', text: data.result });
      } else if (botTarget) {
        botTarget.textContent = 'Nyuwun sewu, bot dereng saged mangsuli (Tidak ada respon).';
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        if (!currentFile && conversationHistory.at(-1)?.role === 'user') {
          conversationHistory.pop();
        }
        if (botTarget) {
          botTarget.innerHTML = `<span class="italic text-xs opacity-80">⏹ Panyuwunan dimandhegake dening pangguna. Monggo tulis pitakonan maneh yen butuh bantuan lur!</span>`;
        }
      } else {
        console.error(err);
        if (!currentFile && conversationHistory.at(-1)?.role === 'user') {
          conversationHistory.pop();
        }
        if (botTarget) {
          renderFriendlyError(botTarget, err.message, {
            text,
            file: currentFile,
            fileType: currentType,
          });
        }
      }
    } finally {
      clearTimeout(slowTimer);
      if (activeAbortController === controller) {
        activeAbortController = null;
      }
      setRequestInFlight(false);
      smoothScrollToBottom();
    }
  });
}

// Quick Chips Handler
if (quickChips) {
  quickChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      if (userInput && chatForm) {
        userInput.value = chip.textContent.trim();
        chatForm.dispatchEvent(new Event('submit'));
      }
    });
  });
}

// ================= KATALOG & MODAL DESTINASI (salatiga.html) =================
function getBadgeClasses(tone, isRight = false) {
  if (tone === 'terracotta') {
    return isRight
      ? 'bg-[#bc4749] text-white'
      : 'bg-[#07130c]/90 text-[#f4a261] border border-[#bc4749]/60';
  }
  if (tone === 'amber') {
    return 'bg-[#d4a373] text-[#07130c] font-extrabold';
  }
  if (tone === 'orange') {
    return 'bg-[#07130c]/90 text-[#f4a261] border border-[#d4a373]/50';
  }
  if (tone === 'green') {
    return 'bg-[#1b4332] text-[#faedcd] border border-[#d4a373]/40';
  }
  return 'bg-[#07130c]/90 text-[#faedcd] border border-[#d4a373]/50';
}

function createSpotCardElement(spot, index) {
  const card = document.createElement('article');
  card.className = 'spot-card spot-card-glass rounded-3xl overflow-hidden flex flex-col group';
  card.dataset.category = spot.category;
  card.dataset.spotId = spot.id;

  const loadingAttr = index < 3 ? 'eager' : 'lazy';
  const ctaClasses =
    spot.ctaTone === 'terracotta'
      ? 'bg-[#bc4749] hover:bg-[#8b263e] text-white'
      : 'bg-[#1b4332] hover:bg-[#2d6a4f] text-[#faedcd] border border-[#d4a373]/50';

  const priceColor = spot.category === 'alam' ? 'text-[#faedcd]' : 'text-[#f4a261]';
  const tagsHTML = spot.tags
    .map(
      (tag) =>
        `<span class="text-[10px] bg-[#07130c]/80 text-[#d4a373] border border-[#d4a373]/30 px-2 py-0.5 rounded-md font-medium">${escapeHTML(tag)}</span>`,
    )
    .join('');

  card.innerHTML = `
    <div class="spot-thumb-frame h-52 overflow-hidden relative cursor-pointer" data-open-modal="${escapeHTML(spot.id)}">
      <img
        src="${escapeHTML(spot.image)}"
        alt="${escapeHTML(spot.alt)}"
        width="800"
        height="500"
        loading="${loadingAttr}"
        decoding="async"
        class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />
      <span class="mobile-no-blur absolute top-3 left-3 ${getBadgeClasses(spot.badgeLeftTone, false)} text-[11px] font-bold px-3 py-1 rounded-full shadow-sm backdrop-blur-sm">${escapeHTML(spot.badgeLeft)}</span>
      <span class="absolute top-3 right-3 ${getBadgeClasses(spot.badgeRightTone, true)} text-[11px] font-bold px-2.5 py-1 rounded-full">${escapeHTML(spot.badgeRight)}</span>
      <div class="mobile-no-blur absolute bottom-2 left-3 bg-black/70 backdrop-blur-sm text-amber-300 text-[11px] font-semibold px-2 py-0.5 rounded-lg flex items-center gap-1">
        <span>⭐ ${escapeHTML(spot.rating)}</span>
        <span class="text-white/85 font-normal">(${escapeHTML(spot.reviews)})</span>
      </div>
    </div>
    <div class="p-5 flex-1 flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between gap-2 text-[11px] text-[#d4a373] font-semibold mb-1">
          <span class="truncate">⏰ ${escapeHTML(spot.cardHours)}</span>
          <span class="truncate text-right">📍 ${escapeHTML(spot.location)}</span>
        </div>
        <h3 class="font-bold text-lg text-[#faedcd] font-heritage leading-snug cursor-pointer hover:text-[#f4a261] transition-colors" data-open-modal="${escapeHTML(spot.id)}">
          ${escapeHTML(spot.title)}
        </h3>
        <p class="text-xs text-[#faedcd]/85 mt-2 leading-relaxed">${escapeHTML(spot.shortDescription)}</p>
        <div class="mt-3 flex flex-wrap gap-1.5">${tagsHTML}</div>
      </div>
      <div class="mt-4 pt-3 border-t border-[#d4a373]/30 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <span class="text-[10px] text-[#faedcd]/65 block leading-tight">${escapeHTML(spot.priceLabel)}</span>
          <span class="text-xs font-bold ${priceColor} truncate block">${escapeHTML(spot.cardPrice)}</span>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" data-open-modal="${escapeHTML(spot.id)}" class="bg-[#07130c]/85 hover:bg-[#1b4332] text-[#faedcd] border border-[#d4a373]/40 text-xs font-semibold px-2.5 py-2 rounded-xl transition-all">
            Deleng Detail
          </button>
          <button type="button" data-ask-ai="${escapeHTML(spot.id)}" class="${ctaClasses} text-xs font-bold px-3 py-2 rounded-xl transition-all shadow-sm">
            Tanya AI
          </button>
        </div>
      </div>
    </div>
  `;

  return card;
}

function updateFloatingToggleVisibility() {
  if (!chatToggleBtn) return;
  const widgetOpen = Boolean(chatWidget && !chatWidget.classList.contains('hidden'));
  const modalOpen = Boolean(spotDetailModal && !spotDetailModal.classList.contains('hidden'));
  chatToggleBtn.classList.toggle('hidden', widgetOpen || modalOpen);
}

function toggleChat(forceOpen) {
  if (!chatWidget) return;
  const shouldOpen =
    typeof forceOpen === 'boolean' ? forceOpen : chatWidget.classList.contains('hidden');
  chatWidget.classList.toggle('hidden', !shouldOpen);
  updateFloatingToggleVisibility();
  if (shouldOpen && userInput) {
    userInput.focus();
  }
}

function askAI(promptText) {
  if (spotDetailModal && !spotDetailModal.classList.contains('hidden')) {
    closeSpotModal();
  }
  toggleChat(true);
  if (userInput && chatForm) {
    userInput.value = promptText;
    chatForm.dispatchEvent(new Event('submit'));
  }
}

function openSpotModal(spotId) {
  const spot = DESTINATIONS.find((item) => item.id === spotId);
  if (!spot || !spotDetailModal) return;

  if (modalImage) {
    modalImage.src = spot.image;
    modalImage.alt = spot.alt;
  }
  if (modalBadge) modalBadge.textContent = `${spot.badgeLeft} • ⭐ ${spot.rating}`;
  if (modalTitle) modalTitle.textContent = spot.title;
  if (modalDescription) modalDescription.textContent = spot.fullDescription;
  if (modalHours) modalHours.textContent = spot.openingHours;
  if (modalPrice) modalPrice.textContent = spot.priceRange;
  if (modalBestTime) modalBestTime.textContent = spot.bestTime;
  if (modalLocation) modalLocation.textContent = spot.location;
  if (modalMapsLink) modalMapsLink.href = spot.mapsUrl;
  if (modalAskBtn) modalAskBtn.dataset.aiPrompt = spot.aiPrompt;

  spotDetailModal.classList.remove('hidden');
  document.body.classList.add('overflow-hidden');
  updateFloatingToggleVisibility();
  if (modalCloseBtn) modalCloseBtn.focus();
}

function closeSpotModal() {
  if (!spotDetailModal) return;
  spotDetailModal.classList.add('hidden');
  document.body.classList.remove('overflow-hidden');
  updateFloatingToggleVisibility();
}

function syncCategoryButtonsUI() {
  const navItems = document.querySelectorAll('.nav-item');
  const filterPills = document.querySelectorAll('.filter-pill');

  navItems.forEach((item) => {
    item.classList.toggle('active-nav', item.dataset.category === activeCategory);
  });

  filterPills.forEach((pill) => {
    const isActive = pill.dataset.category === activeCategory;
    pill.classList.toggle('active-pill', isActive);
    pill.classList.toggle('bg-[#1b4332]', isActive);
    pill.classList.toggle('bg-[#07130c]/75', !isActive);
  });
}

function applyCatalogFilters() {
  if (!destinasiGrid) return;
  syncCategoryButtonsUI();

  const matchedIds = new Set(
    filterDestinations(DESTINATIONS, activeCategory, searchQuery).map((item) => item.id),
  );

  const cards = destinasiGrid.querySelectorAll('.spot-card');
  cards.forEach((card) => {
    const visible = matchedIds.has(card.dataset.spotId);
    card.style.display = visible ? 'flex' : 'none';
  });

  if (emptyState) {
    emptyState.classList.toggle('hidden', matchedIds.size > 0);
  }
  if (clearSearchBtn) {
    clearSearchBtn.classList.toggle('hidden', searchQuery.trim().length === 0);
  }
}

function initCatalogPage() {
  if (!destinasiGrid) return;

  const fragment = document.createDocumentFragment();
  DESTINATIONS.forEach((spot, index) => {
    fragment.appendChild(createSpotCardElement(spot, index));
  });
  destinasiGrid.replaceChildren(fragment);

  // Event delegation untuk modal & Tanya AI di setiap kartu
  destinasiGrid.addEventListener('click', (e) => {
    const askTrigger = e.target.closest('[data-ask-ai]');
    if (askTrigger) {
      const spot = DESTINATIONS.find((item) => item.id === askTrigger.dataset.askAi);
      if (spot) askAI(spot.aiPrompt);
      return;
    }

    const modalTrigger = e.target.closest('[data-open-modal]');
    if (modalTrigger) {
      openSpotModal(modalTrigger.dataset.openModal);
    }
  });

  // Listener filter kategori (navbar + pills)
  document.querySelectorAll('.nav-item, .filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.category || 'all';
      applyCatalogFilters();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      applyCatalogFilters();
    });
  }

  if (clearSearchBtn) {
    clearSearchBtn.addEventListener('click', () => {
      searchQuery = '';
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      applyCatalogFilters();
    });
  }

  if (resetFilterBtn) {
    resetFilterBtn.addEventListener('click', () => {
      activeCategory = 'all';
      searchQuery = '';
      if (searchInput) searchInput.value = '';
      applyCatalogFilters();
    });
  }

  if (navAskBtn) {
    navAskBtn.addEventListener('click', () => toggleChat());
  }
  if (chatToggleBtn) {
    chatToggleBtn.addEventListener('click', () => toggleChat(true));
  }
  if (widgetCloseBtn) {
    widgetCloseBtn.addEventListener('click', () => toggleChat(false));
  }

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeSpotModal);
  }
  if (spotDetailModal) {
    spotDetailModal.addEventListener('click', (e) => {
      if (e.target === spotDetailModal) closeSpotModal();
    });
  }
  if (modalAskBtn) {
    modalAskBtn.addEventListener('click', () => {
      const prompt = modalAskBtn.dataset.aiPrompt;
      if (prompt) askAI(prompt);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && spotDetailModal && !spotDetailModal.classList.contains('hidden')) {
      closeSpotModal();
    }
  });

  applyCatalogFilters();
}

window.addEventListener('DOMContentLoaded', () => {
  initAmbientVideo();
  initCatalogPage();
});
