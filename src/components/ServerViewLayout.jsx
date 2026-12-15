import ServerSidebar from './ServerSidebar'
import ChannelList from './ChannelList'
import Chat from './Chat'
import MembersPanel from './MembersPanel'
import MembersDrawer from './MembersDrawer'
import ChannelsDrawer from './ChannelsDrawer'
import MobileBottomNav from './MobileBottomNav'
import UserSettingsModal from './UserSettingsModal'
import ServerSettingsModal from './ServerSettingsModal'
import ChannelSettingsModal from './ChannelSettingsModal'
import AppChrome from './AppChrome'

export default function ServerViewLayout(props) {
  const {
    t, id, navigate, user, signOut, servers, channels, categories, members, canManageMemberRoles,
    activeChannelId, emojis, banStatus, setActiveChannelId, serverName, serverTag, createChannel,
    createCategory, deleteCategory, deleteChannel, moveChannel, moveCategory, collapsedCategories,
    toggleCategoryCollapse, userSettingsOpen, setUserSettingsOpen, userSettingsSection, setUserSettingsSection,
    serverSettingsOpen, setServerSettingsOpen, channelSettingsOpen, setChannelSettingsOpen,
    membersDrawerOpen, closeMembersPanel, openMembersPanel, channelsDrawerOpen, closeChannelsDrawer,
    openChannelsDrawer, selectChannelFromDrawer, voicePresence, voiceScreenSharingUserIds,
    rtcVoiceChannelId, rtcVoiceChannelMeta, rtcVoiceConnectedCount, handleVoiceSessionChange,
    registerVoiceSidebarControls, voiceSidebarControls,
    connectedUserIds, activityByUserId, gameRanking, serverOwnerId, refreshServerMembers, refreshServerList,
    channelPermissions, togglePermission, userPermissions, toggleUserPermission, updateChannel,
    selectedMemberId, setSelectedMemberId, toast, showInlineMembersPanel, setAppearOnline, activeChannel,
  } = props

  if (banStatus?.banned) {
    return (
      <AppChrome>
        <section className="card" style={{ maxWidth: 680, margin: '2rem auto' }}>
          <h2>{t('serverView.banTitle')}</h2>
          <p className="muted">
            {t('serverView.banBody')}
          </p>
          {banStatus.reason ? (
            <p>
              <strong>{t('serverView.reason')}</strong> {banStatus.reason}
            </p>
          ) : null}
          {banStatus.expires_at ? (
            <p>
              <strong>{t('serverView.expires')}</strong> {new Date(banStatus.expires_at).toLocaleString()}
            </p>
          ) : (
            <p>
              <strong>{t('serverView.duration')}</strong> {t('serverView.permanent')}
            </p>
          )}
          <div style={{ marginTop: '1rem' }}>
            <button type="button" className="btn secondary" onClick={() => navigate('/')}>
              {t('serverView.backHome')}
            </button>
          </div>
        </section>
      </AppChrome>
    )
  }

  const channelListProps = {
    serverName,
    serverTag,
    categories,
    channels,
    activeChannelId,
    onCreateChannel: createChannel,
    onCreateCategory: createCategory,
    onDeleteCategory: deleteCategory,
    onDeleteChannel: deleteChannel,
    onMoveChannel: moveChannel,
    onMoveCategory: moveCategory,
    collapsedCategories,
    onToggleCategory: toggleCategoryCollapse,
    user,
    onLogout: signOut,
    onOpenUserSettings: () => {
      setUserSettingsSection('profile')
      setUserSettingsOpen(true)
    },
    onOpenServerSettings: () => setServerSettingsOpen(true),
    onOpenAdminDashboard: () => navigate('/admin'),
    onSetAppearOnline: setAppearOnline,
    schedulerStreamerUsername: import.meta.env.VITE_SCHEDULER_STREAMER_USERNAME,
    voicePresence,
    voiceScreenSharingUserIds,
    voiceSidebarControls,
    exportChannelId:
      activeChannel && activeChannel.type !== 'voice' ? activeChannelId : null,
  }

  return (
    <AppChrome>
      <>
        <div className="app-shell app-shell--server app-shell--conversation-first dakinis-shell">
          <ServerSidebar
            servers={servers}
            activeServerId={id}
            onSelectServer={(sid) => navigate(`/server/${sid}`)}
            homeAction={() => navigate('/')}
            messagesAction={() => navigate('/messages')}
            mediaAction={() => navigate('/media')}
            workspaceAction={() => navigate('/workspace')}
          />
          <ChannelList
            {...channelListProps}
            onSelectChannel={setActiveChannelId}
          />
          <Chat
            serverId={id}
            channelId={activeChannelId}
            channelName={activeChannel?.name}
            channelType={activeChannel?.type}
            serverName={serverName}
            user={user}
            members={members}
            emojis={emojis}
            voiceUserLimit={rtcVoiceChannelMeta?.voice_user_limit}
            voiceConnectedCount={rtcVoiceConnectedCount}
            onVoiceSessionChange={handleVoiceSessionChange}
            onRegisterVoiceSidebarControls={registerVoiceSidebarControls}
            rtcVoiceChannelId={rtcVoiceChannelId}
            rtcVoiceChannelName={rtcVoiceChannelMeta?.name}
            onOpenChannelSettings={() => setChannelSettingsOpen(true)}
            onOpenMembersPanel={showInlineMembersPanel ? undefined : openMembersPanel}
            onOpenChannelsDrawer={openChannelsDrawer}
            onOpenServerSettings={() => setServerSettingsOpen(true)}
            membersCount={members.length}
          />
          {showInlineMembersPanel && (
            <div className="right-column">
              <MembersPanel
                members={members}
                connectedUserIds={connectedUserIds}
                currentUser={user}
                activityByUserId={activityByUserId}
                gameRanking={gameRanking}
                serverId={id}
                canManageMemberRoles={canManageMemberRoles}
                serverOwnerId={serverOwnerId}
                onMemberRolesUpdated={refreshServerMembers}
              />
            </div>
          )}
        </div>

        <ChannelsDrawer
          open={channelsDrawerOpen}
          onClose={closeChannelsDrawer}
          title={serverName || t('channelList.channelsToolbar')}
        >
          <ChannelList
            {...channelListProps}
            onSelectChannel={selectChannelFromDrawer}
            compactHeader
          />
        </ChannelsDrawer>

        {!showInlineMembersPanel && (
          <MembersDrawer open={membersDrawerOpen} onClose={closeMembersPanel}>
            <p className="members-drawer-hint muted small">
              {t('serverView.membersDrawerHint')}
            </p>
            <MembersPanel
              members={members}
              connectedUserIds={connectedUserIds}
              currentUser={user}
              activityByUserId={activityByUserId}
              gameRanking={gameRanking}
              serverId={id}
              canManageMemberRoles={canManageMemberRoles}
              serverOwnerId={serverOwnerId}
              onMemberRolesUpdated={refreshServerMembers}
              onClose={closeMembersPanel}
            />
          </MembersDrawer>
        )}

        <MobileBottomNav
          activeServerId={id}
          serverName={serverName}
          onOpenCommunity={openChannelsDrawer}
        />

        {toast && (
          <div className="toast" role="status">
            <strong>AkoeNet</strong>
            <span>
              {toast.username}: {toast.snippet}
            </span>
          </div>
        )}
        <UserSettingsModal
          open={userSettingsOpen}
          onClose={() => setUserSettingsOpen(false)}
          initialSection={userSettingsSection}
        />
        <ServerSettingsModal
          open={serverSettingsOpen}
          onClose={() => setServerSettingsOpen(false)}
          serverId={id}
          serverName={serverName}
          serverTag={serverTag}
          members={members}
          serverOwnerId={serverOwnerId}
          onMembersRefresh={refreshServerMembers}
          onServerTagUpdated={refreshServerList}
        />
        <ChannelSettingsModal
          open={channelSettingsOpen}
          onClose={() => setChannelSettingsOpen(false)}
          activeChannel={activeChannel}
          permissions={channelPermissions}
          onTogglePermission={togglePermission}
          members={members}
          userPermissions={userPermissions}
          selectedMemberId={selectedMemberId}
          setSelectedMemberId={setSelectedMemberId}
          onToggleUserPermission={toggleUserPermission}
          categories={categories}
          onUpdateChannel={updateChannel}
        />
      </>
    </AppChrome>
  )
}
