/**
 * @name Colorful Usernames
 * @description Consistent, local username colors across Discord.
 * @version 2.1.1
 * @author Havkz
 * @authorLink https://github.com/Havkz
 * @website https://github.com/Havkz/colorful-usernames
 * @source https://github.com/Havkz/colorful-usernames/blob/main/ColorfulUsernames.plugin.js
 */

const ID = 'Colorful Usernames';
const LIST = '[data-list-id="chat-messages"]';
const ROW = '[data-list-item-id^="chat-messages"], li[id^="chat-messages-"]';
const MESSAGE_KEY = /^(?:chat-messages___)?chat-messages[_-](\d+)[_-](\d+)$/;
const MESSAGE_ONLY = /^chat-messages(?:___|[_-])(\d+)$/;
const HEADER = '[id^="message-username-"]';
const REPLY = '[id^="message-reply-context-"], [class*="repliedMessage_"]';
const CONTENT = '[id^="message-content-"], [class*="messageContent_"]';
const USERNAME = '[class^="username_"], [class*=" username_"]';
const cls = name => `:is([class^="${name}_"], [class*=" ${name}_"])`;
const PROFILE = `:is(.user-profile-popout,.user-profile-modal,.user-profile-sidebar,${cls('userProfileOuter')},${cls('userProfileInner')},${cls('profilePanel')})`;
const PERSON = `:is(${PROFILE},${['member', 'peopleListItem', 'voiceUser', 'userRow', 'accountProfileCard', 'reactionDefault', 'reactionSelected', 'result', 'autocompleteRow', 'nameTag', 'discordTag', 'participant', 'userPopout'].map(cls).join(',')})`;
const DM_LINK = 'a[href^="/channels/@me/"]';
const MENTION = cls('mention');
const DM_TITLE = `${cls('title')} :is(${cls('title')},${cls('cursorPointer')})`;
const ACCOUNT_NAME = `${cls('accountPopoutButtonWrapper')} :is(${cls('title')},${cls('username')},${cls('name')})`;
const NICKNAME = cls('nickname');
const NAME = [USERNAME, NICKNAME, cls('globalName'), cls('displayName'), cls('userName'), cls('usernameFont'),
    `${PERSON} :is(${cls('name')},${cls('usernameInner')},${cls('displayNameText')},${cls('primaryName')},${cls('displayNameStyles')})`,
    `${DM_LINK} ${cls('name')}`, DM_TITLE, ACCOUNT_NAME, MENTION,
].join(',');
const ATTRIBUTE = 'data-dm-name-color';
const MARKED = `[${ATTRIBUTE}]`;
const CANDIDATES = `${NAME},${MARKED}`;
const IDENTITY_SCOPE = `:is(${PERSON},${DM_LINK},[data-user-id])`;
const SNOWFLAKE = /^\d+$/;
const AVATAR_ID = /\/(?:avatars\/(\d+)\/|guilds\/\d+\/users\/(\d+)\/avatars\/)/;

// One hue per identity, with separate readable swatches for dark and light surfaces.
const PALETTE = [
    ['#ff8a9a', '#9f2d48'], ['#ffad94', '#9b422d'], ['#f7bf73', '#855013'],
    ['#ecd568', '#6c5700'], ['#cae47b', '#506313'], ['#a2df80', '#366324'],
    ['#73dd99', '#1b653c'], ['#9aeac5', '#0b6250'], ['#66decc', '#00675d'],
    ['#70dce8', '#006274'], ['#80d0fc', '#175e85'], ['#90b8fa', '#265b9e'],
    ['#a1a9ff', '#424da5'], ['#b6a1f4', '#6145a0'], ['#d699fa', '#7a388e'],
    ['#ee9be2', '#902a81'], ['#fa96bf', '#962862'], ['#f9b6d6', '#842951'],
    ['#e9b9a0', '#754b38'], ['#d4cbac', '#665638'], ['#b6d6a6', '#486242'],
    ['#a3ceda', '#3b5f6a'], ['#aebedf', '#485a7f'], ['#cdb7db', '#645073'],
];

function colorIndex(userId) {
    let hash = 2166136261;
    for (let i = 0; i < userId.length; i++) hash = Math.imul(hash ^ userId.charCodeAt(i), 16777619);
    hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
    return ((hash ^ (hash >>> 13)) >>> 0) % PALETTE.length;
}

function hue(hex) {
    const [r, g, b] = hex.slice(1).match(/../g).map(value => parseInt(value, 16));
    const max = Math.max(r, g, b);
    const delta = max - Math.min(r, g, b);
    return (60 * (max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta) + 360) % 360;
}

const HUES = PALETTE.map(pair => pair.map(hue));
const distinct = (a, b) => HUES[a].every((value, mode) => {
    const difference = Math.abs(value - HUES[b][mode]);
    return Math.min(difference, 360 - difference) >= 75;
});
const validIndex = index => Number.isInteger(index) && index >= 0 && index < PALETTE.length;

module.exports = class ColorfulUsernames {
    start() {
        const { ChannelStore, SelectedChannelStore, MessageStore, ReferencedMessageStore, UserStore } = BdApi.Webpack.Stores;
        if (!ChannelStore?.getChannel || !SelectedChannelStore?.getChannelId ||
            !SelectedChannelStore?.addChangeListener || !MessageStore?.getMessage) {
            BdApi.UI.showToast(`${ID} could not find the required Discord stores.`, { type: 'error' });
            return;
        }
        Object.assign(this, { ChannelStore, SelectedChannelStore, MessageStore, ReferencedMessageStore, UserStore });
        const rules = PALETTE.map(([dark, light], index) => {
            const selector = `[${ATTRIBUTE}="${index}"]`;
            return `html ${selector} { --dnc-color: ${dark}; }\n.theme-light ${selector} { --dnc-color: ${light}; }`;
        });
        BdApi.DOM.addStyle(ID, `@media (forced-colors: none) {
${rules.join('\n')}
${DM_LINK} ${MARKED} { --dnc-display-color: hsl(from var(--dnc-color) h calc(s * 0.5) l); }
html ${MARKED}${MARKED},
html ${MARKED} :is(${cls('gradient')},${cls('displayNameText')},${cls('displayNameStyles')},${cls('usernameFont')}) {
    color: var(--dnc-display-color, var(--dnc-color)) !important;
    -webkit-text-fill-color: currentColor !important;
}
}`);
        this.active = true;
        this.observer = new MutationObserver(this.onMutations);
        this.SelectedChannelStore.addChangeListener(this.syncChannel);
        this.UserStore?.addChangeListener?.(this.syncChannel);
        this.observer.observe(document.body, {
            childList: true, subtree: true, characterData: true, attributes: true,
            attributeFilter: ['data-list-item-id', 'data-user-id', 'id', 'href', 'src'],
        });
        this.syncChannel();
    }

    stop() {
        this.active = false;
        this.SelectedChannelStore?.removeChangeListener(this.syncChannel);
        this.UserStore?.removeChangeListener?.(this.syncChannel);
        this.observer?.disconnect();
        this.flushColors();
        this.clearMarks();
        this.channelId = this.selfId = this.recipientId = null;
        BdApi.DOM.removeStyle(ID);
    }

    clearMarks() {
        document.querySelectorAll(MARKED).forEach(name => name.removeAttribute(ATTRIBUTE));
    }

    syncChannel = () => {
        const channel = this.ChannelStore.getChannel(this.SelectedChannelStore.getChannelId());
        const id = channel?.id ?? null;
        const selfId = this.UserStore?.getCurrentUser?.()?.id ?? null;
        if (id === this.channelId && selfId === this.selfId && this.initialized) return;
        this.initialized = true;
        if (selfId !== this.selfId) {
            this.flushColors();
            this.selfId = selfId;
            const key = `colors-${selfId}`;
            const saved = selfId ? BdApi.Data.load(ID, key) : null;
            const legacy = selfId && saved == null
                ? BdApi.Data.load('HavkzNameColors', key) ?? BdApi.Data.load('DMNameColors', key)
                : null;
            this.colors = Object.assign(Object.create(null), saved ?? legacy);
            if (legacy != null) BdApi.Data.save(ID, key, this.colors);
        }
        this.channelId = id;
        this.direct = channel?.type === 1;
        this.recipientId = this.direct ? this.dmRecipient(channel) : null;
        this.refresh(document.body);
    };

    flushColors = () => {
        if (this.saveTimer == null) return;
        clearTimeout(this.saveTimer);
        this.saveTimer = null;
        BdApi.Data.save(ID, `colors-${this.selfId}`, this.colors);
    };

    assignedColor(userId, direct = false) {
        userId = String(userId);
        if (!this.selfId) return colorIndex(userId);
        const saved = this.colors[userId];
        let index = validIndex(saved) ? saved : colorIndex(userId);
        if (userId !== this.selfId && (direct || userId === this.recipientId || this.ChannelStore.getDMFromUserId?.(userId))) {
            const savedSelf = this.colors[this.selfId];
            const own = validIndex(savedSelf) ? savedSelf : colorIndex(this.selfId);
            for (let step = 0; step < PALETTE.length && !distinct(index, own); step++) {
                index = (index + 5) % PALETTE.length;
            }
        }
        if (saved !== index) {
            this.colors[userId] = index;
            this.saveTimer ??= setTimeout(this.flushColors, 100);
            if (validIndex(saved) && !this.refreshQueued) {
                this.refreshQueued = true;
                queueMicrotask(() => {
                    this.refreshQueued = false;
                    if (this.active) this.refresh(document.body);
                });
            }
        }
        return index;
    }

    dmRecipient(channel) {
        return channel.getRecipientId?.() ?? channel.recipients?.[0];
    }

    refresh(root) {
        root.querySelectorAll(`${LIST} :is(${ROW})`).forEach(this.colorRow);
        root.querySelectorAll(CANDIDATES).forEach(this.colorName);
    }

    onMutations = records => {
        const rows = new Set(), names = new Set(), scopes = new Set();
        for (const record of records) {
            const node = record.target.nodeType === 1 ? record.target : record.target.parentElement;
            if (!node?.isConnected) continue;
            const row = node.closest(ROW);
            if (row?.closest(LIST)) rows.add(row);
            const name = node.closest(CANDIDATES);
            if (name) names.add(name);
            if (record.type === 'attributes') {
                // A recycled member/sidebar row can change identity without replacing its name node.
                const scope = node.closest(IDENTITY_SCOPE);
                if (scope) scopes.add(scope);
            }
            for (const added of record.addedNodes) if (added.nodeType === 1 && added.isConnected) scopes.add(added);
        }
        for (const scope of scopes) {
            if (scope.matches(ROW) && scope.closest(LIST)) rows.add(scope);
            if (scope.matches(CANDIDATES)) names.add(scope);
            scope.querySelectorAll(ROW).forEach(row => { if (row.closest(LIST)) rows.add(row); });
            scope.querySelectorAll(CANDIDATES).forEach(name => names.add(name));
        }
        rows.forEach(this.colorRow);
        names.forEach(this.colorName);
    };

    colorName = name => {
        const mention = name.matches(MENTION);
        if (name.closest(ROW)?.closest(LIST) && !mention) return;
        if (!name.matches(NAME) || (!mention && name.parentElement?.closest(NAME)) ||
            (!mention && name.closest(CONTENT))) {
            name.removeAttribute(ATTRIBUTE);
            return;
        }
        const link = name.closest(DM_LINK);
        const channelId = link?.getAttribute('href')?.match(/^\/channels\/@me\/(\d+)(?:\/|$)/)?.[1];
        const channel = channelId && this.ChannelStore.getChannel(channelId);
        const direct = channel?.type === 1;
        const userId = direct ? this.dmRecipient(channel) : this.personId(name, mention) ??
            (!mention && name.matches(DM_TITLE) ? this.recipientId : null) ??
            (!mention && name.matches(ACCOUNT_NAME) ? this.selfId : null);
        if (SNOWFLAKE.test(userId ?? '')) this.mark(name, this.assignedColor(userId, direct));
        else name.removeAttribute(ATTRIBUTE);
    };

    personId(name, mention) {
        const scope = name.closest(PERSON);
        const explicit = name.closest('[data-user-id]')?.getAttribute('data-user-id');
        if (SNOWFLAKE.test(explicit ?? '')) return explicit;
        let fiber = BdApi.ReactUtils?.getInternalInstance?.(name);
        if (fiber?.alternate && BdApi.ReactUtils?.getProps) {
            const committed = BdApi.ReactUtils.getProps(name);
            if (committed && fiber.alternate.memoizedProps === committed) fiber = fiber.alternate;
        }
        // Discord reuses name components. Read identity from their nearest React owner, never from visible text.
        for (let depth = 0; fiber && depth < 22; depth++, fiber = fiber.return) {
            const props = fiber.memoizedProps;
            if (!props) continue;
            if (mention && (props.roleId || props.channelId || depth >= 7)) break;
            const candidate = props.user?.id ?? props.displayProfile?.userId ?? props.member?.userId ??
                props.voiceState?.userId ?? props.recipient?.id ?? props.result?.record?.id ?? props.userId ??
                (!mention && props.message && name.matches(`${USERNAME},${NICKNAME}`) ? props.message.author?.id : null);
            if (SNOWFLAKE.test(candidate ?? '') && (!mention || !this.UserStore?.getUser || this.UserStore.getUser(candidate))) return candidate;
            if (!mention && props.channel?.type === 1) return this.dmRecipient(props.channel);
            if (fiber.stateNode === scope?.parentElement || props.message) break;
        }
        if (mention || !scope) return;
        // Some virtualized rows only expose a user identity on their avatar.
        let userId;
        for (const image of scope.querySelectorAll('img[src*="/avatars/"]')) {
            const match = AVATAR_ID.exec(image.getAttribute('src'));
            const id = match?.[1] ?? match?.[2];
            if (!id) continue;
            if (userId && userId !== id) return;
            userId = id;
        }
        return userId;
    }

    mark(name, index) {
        const value = String(index);
        if (name.getAttribute(ATTRIBUTE) !== value) name.setAttribute(ATTRIBUTE, value);
    }

    colorRow = row => {
        const key = row.getAttribute('data-list-item-id');
        const match = MESSAGE_KEY.exec(key) || MESSAGE_KEY.exec(row.id);
        const names = new Map();
        const addName = (name, userId) => {
            if (SNOWFLAKE.test(userId ?? '')) names.set(name, this.assignedColor(userId, this.direct));
        };
        if (!match || match[1] === this.channelId) {
            const messageId = match?.[2] || (MESSAGE_ONLY.exec(key) || MESSAGE_ONLY.exec(row.id))?.[1] ||
                /^message-content-(\d+)$/.exec(row.querySelector('[id^="message-content-"]')?.id)?.[1];
            const message = messageId && this.MessageStore.getMessage(this.channelId, messageId);
            const reference = message?.messageReference ?? message?.message_reference;
            let replyAuthor;
            if (reference && (reference.channel_id ?? reference.channelId) === this.channelId) {
                const id = reference.message_id ?? reference.messageId;
                if (id) replyAuthor = (this.MessageStore.getMessage(this.channelId, id) ??
                    this.ReferencedMessageStore?.getMessageByReference?.(reference)?.message)?.author?.id;
            }
            // Compact messages and reply previews can show a username without the normal header ID.
            for (const name of row.querySelectorAll(USERNAME)) {
                if (name.closest(ROW) !== row || name.parentElement.closest(USERNAME)) continue;
                const reply = name.closest(REPLY);
                if (reply && row.contains(reply)) addName(name, replyAuthor);
                else if (!name.closest(CONTENT)) addName(name, message?.author?.id);
            }
            for (const header of row.querySelectorAll(HEADER)) {
                if (header.closest(ROW) !== row || header.closest(REPLY) || header.closest(CONTENT) || header.querySelector(USERNAME)) continue;
                const headerId = /^message-username-(\d+)$/.exec(header.id)?.[1];
                const author = message?.author ?? (headerId && this.MessageStore.getMessage(this.channelId, headerId)?.author);
                addName(header, author?.id);
            }
        }
        row.querySelectorAll(MARKED).forEach(marked => {
            if (!names.has(marked) && marked.closest(ROW) === row && !marked.matches(MENTION)) marked.removeAttribute(ATTRIBUTE);
        });
        for (const [name, index] of names) this.mark(name, index);
    };
};
