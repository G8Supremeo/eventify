import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiFetch, TOKEN_KEY } from '../utils/api'

export const fetchMe = createAsyncThunk('auth/fetchMe', async (_arg, { rejectWithValue }) => {
  try {
    const data = await apiFetch('/me')
    return data.user
  } catch (err) {
    return rejectWithValue(err.message)
  }
})

export const registerUser = createAsyncThunk('auth/register', async (form, { rejectWithValue }) => {
  try {
    const data = await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(form) })
    localStorage.setItem(TOKEN_KEY, data.token)
    return data.user
  } catch (err) {
    return rejectWithValue(err.message)
  }
})

export const loginUser = createAsyncThunk('auth/login', async (form, { rejectWithValue }) => {
  try {
    const data = await apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(form) })
    localStorage.setItem(TOKEN_KEY, data.token)
    return data.user
  } catch (err) {
    return rejectWithValue(err.message)
  }
})

export const updateProfile = createAsyncThunk('auth/updateProfile', async (form, { rejectWithValue }) => {
  try {
    const data = await apiFetch('/me', { method: 'PUT', body: JSON.stringify(form) })
    return data.user
  } catch (err) {
    return rejectWithValue(err.message)
  }
})

const initialState = {
  user: null,
  status: 'idle', // idle | loading | succeeded | failed
  error: null,
  hydrated: false,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      localStorage.removeItem(TOKEN_KEY)
      state.user = null
      state.status = 'idle'
      state.error = null
      state.hydrated = true
    },
    clearAuthError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMe.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.user = action.payload
        state.status = 'succeeded'
        state.error = null
        state.hydrated = true
      })
      .addCase(fetchMe.rejected, (state, action) => {
        state.user = null
        state.status = 'failed'
        state.error = action.payload
        state.hydrated = true
        localStorage.removeItem(TOKEN_KEY)
      })
      .addCase(loginUser.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.user = action.payload
        state.status = 'succeeded'
        state.hydrated = true
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload
      })
      .addCase(registerUser.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.user = action.payload
        state.status = 'succeeded'
        state.hydrated = true
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload
      })
  },
})

export const { logout, clearAuthError } = authSlice.actions
export default authSlice.reducer
