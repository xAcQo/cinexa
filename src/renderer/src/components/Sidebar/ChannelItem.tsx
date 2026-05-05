import React, { useState } from 'react'
import { Channel, useAppStore } from '../../store/useAppStore'

interface Props {
  channel: Channel
  onSelect: (ch: Channel) => void
}

export default function ChannelItem({ channel, onSelect }: Props): JSX.Element {
  const { currentChannel, favorites, toggleFavorite } = useAppStore()
  const [imgError, setImgError] = useState(false)
  const isActive = currentChannel?.id === channel.id
  const isFav = favorites.includes(channel.id)

  return (
    <div
      onClick={() => onSelect(channel)}
      className={`flex items-center gap-3 px-3 py-2 mx-2 rounded-lg cursor-pointer group transition-colors ${
        isActive ? 'bg-netflix-red/20 border border-netflix-red/40' : 'hover:bg-netflix-card'
      }`}
    >
      {/* Logo */}
      <div className="w-8 h-8 flex-shrink-0 rounded overflow-hidden bg-netflix-card">
        {channel.logo && !imgError ? (
          <img
            src={channel.logo}
            alt=""
            className="w-full h-full object-contain"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg className="w-4 h-4 text-netflix-muted" fill="currentColor" viewBox="0 0 24 24">
              <path d="M21 3H3a2 2 0 00-2 2v12a2 2 0 002 2h5v2h8v-2h5a2 2 0 002-2V5a2 2 0 00-2-2zm0 14H3V5h18v12z" />
            </svg>
          </div>
        )}
      </div>

      {/* Name */}
      <span
        className={`flex-1 text-sm truncate ${isActive ? 'text-white font-medium' : 'text-netflix-text group-hover:text-white'}`}
      >
        {channel.name}
      </span>

      {/* Favorite star */}
      <button
        onClick={(e) => {
          e.stopPropagation()
          toggleFavorite(channel.id)
          window.api.storeSet('favorites', useAppStore.getState().favorites)
        }}
        className={`opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ${isFav ? '!opacity-100 text-yellow-400' : 'text-netflix-muted hover:text-yellow-400'}`}
      >
        <svg className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
        </svg>
      </button>
    </div>
  )
}
