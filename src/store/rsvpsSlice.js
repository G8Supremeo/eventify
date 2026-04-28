import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiFetch } from '../utils/api'

export const submitRsvp = createAsyncThunk(
  'rsvps/submit',
  async ({ eventId, status, guestCount = 1, note = '', notifyBeforeMinutes = 60 }, { rejectWithValue }) => {
    try {
      const data = await apiFetch(`/events/${eventId}/rsvp`, {
        method: 'POST',
        body: JSON.stringify({ status, guestCount, note, notifyBeforeMinutes }),
      })
      return { eventId, rsvp: data.rsvp }
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

export const cancelRsvp = createAsyncThunk('rsvps/cancel', async (eventId, { rejectWithValue }) => {
  try {
    await apiFetch(`/events/${eventId}/rsvp`, { method: 'DELETE' })
    return eventId
  } catch (err) {
    return rejectWithValue(err.message)
  }
})

export const fetchMyRsvps = createAsyncThunk('rsvps/mine', async (_arg, { rejectWithValue }) => {
  try {
    const data = await apiFetch('/me/rsvps')
    return data.rsvps
  } catch (err) {
    return rejectWithValue(err.message)
  }
})

export const fetchEventRsvps = createAsyncThunk(
  'rsvps/event',
  async (eventId, { rejectWithValue }) => {
    try {
      const data = await apiFetch(`/events/${eventId}/rsvps`)
      return { eventId, rsvps: data.rsvps }
    } catch (err) {
      return rejectWithValue(err.message)
    }
  },
)

const initialState = {
  mine: [],
  byEvent: {},
  status: 'idle',
  error: null,
}

const rsvpsSlice = createSlice({
  name: 'rsvps',
  initialState,
  reducers: {
    clearRsvpError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyRsvps.fulfilled, (state, action) => {
        state.mine = action.payload
      })
      .addCase(fetchEventRsvps.fulfilled, (state, action) => {
        state.byEvent[action.payload.eventId] = action.payload.rsvps
      })
      .addCase(submitRsvp.rejected, (state, action) => {
        state.error = action.payload
      })
      .addCase(cancelRsvp.fulfilled, (state, action) => {
        state.mine = state.mine.filter((r) => r.event.id !== action.payload)
      })
  },
})

export const { clearRsvpError } = rsvpsSlice.actions
export default rsvpsSlice.reducer
