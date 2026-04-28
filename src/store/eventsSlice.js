import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiFetch } from '../utils/api'

export const fetchEvents = createAsyncThunk(
  'events/fetchAll',
  async (params = {}, { rejectWithValue }) => {
    try {
      const search = new URLSearchParams()
      if (params.category) search.set('category', params.category)
      if (params.search) search.set('search', params.search)
      if (params.when) search.set('when', params.when)
      const qs = search.toString()
      const data = await apiFetch(`/events${qs ? `?${qs}` : ''}`)
      return data.events
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

export const fetchMyEvents = createAsyncThunk('events/fetchMine', async (_arg, { rejectWithValue }) => {
  try {
    const data = await apiFetch('/events/mine')
    return data.events
  } catch (err) {
    return rejectWithValue(err.message)
  }
})

export const fetchEventById = createAsyncThunk(
  'events/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      // Numeric id -> /events/:id, otherwise treat as shareId
      const path = /^\d+$/.test(String(id)) ? `/events/${id}` : `/events/share/${id}`
      const data = await apiFetch(path)
      return data
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

export const createEvent = createAsyncThunk('events/create', async (form, { rejectWithValue }) => {
  try {
    const data = await apiFetch('/events', { method: 'POST', body: JSON.stringify(form) })
    return data.event
  } catch (err) {
    return rejectWithValue(err.message)
  }
})

export const updateEvent = createAsyncThunk(
  'events/update',
  async ({ id, ...form }, { rejectWithValue }) => {
    try {
      const data = await apiFetch(`/events/${id}`, { method: 'PUT', body: JSON.stringify(form) })
      return data.event
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

export const deleteEvent = createAsyncThunk('events/delete', async (id, { rejectWithValue }) => {
  try {
    await apiFetch(`/events/${id}`, { method: 'DELETE' })
    return id
  } catch (err) {
    return rejectWithValue(err.message)
  }
})

const initialState = {
  list: [],
  mine: [],
  current: null,
  currentMeta: { myRsvp: null, isOwner: false },
  status: 'idle',
  error: null,
  filters: { category: 'all', search: '', when: 'upcoming' },
}

const eventsSlice = createSlice({
  name: 'events',
  initialState,
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload }
    },
    clearCurrent: (state) => {
      state.current = null
      state.currentMeta = { myRsvp: null, isOwner: false }
    },
    setCurrentRsvp: (state, action) => {
      state.currentMeta.myRsvp = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchEvents.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchEvents.fulfilled, (state, action) => {
        state.list = action.payload
        state.status = 'succeeded'
        state.error = null
      })
      .addCase(fetchEvents.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload
      })
      .addCase(fetchMyEvents.fulfilled, (state, action) => {
        state.mine = action.payload
      })
      .addCase(fetchEventById.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchEventById.fulfilled, (state, action) => {
        state.current = action.payload.event
        state.currentMeta = {
          myRsvp: action.payload.myRsvp || null,
          isOwner: action.payload.isOwner || false,
        }
        state.status = 'succeeded'
        state.error = null
      })
      .addCase(fetchEventById.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload
        state.current = null
      })
      .addCase(createEvent.fulfilled, (state, action) => {
        state.mine = [action.payload, ...state.mine]
      })
      .addCase(updateEvent.fulfilled, (state, action) => {
        const updated = action.payload
        state.mine = state.mine.map((e) => (e.id === updated.id ? updated : e))
        state.list = state.list.map((e) => (e.id === updated.id ? updated : e))
        if (state.current && state.current.id === updated.id) state.current = updated
      })
      .addCase(deleteEvent.fulfilled, (state, action) => {
        const id = action.payload
        state.mine = state.mine.filter((e) => e.id !== id)
        state.list = state.list.filter((e) => e.id !== id)
        if (state.current && state.current.id === id) {
          state.current = null
          state.currentMeta = { myRsvp: null, isOwner: false }
        }
      })
  },
})

export const { setFilters, clearCurrent, setCurrentRsvp } = eventsSlice.actions
export default eventsSlice.reducer
