import { useCallback, useEffect, useState } from 'react'
import { AppDataContext } from '../hooks/useAppData'
import {
  changeAdminPasswordApi,
  getAdminProfileApi,
  loginAdminApi,
  registerAdminApi,
  updateAdminProfileApi,
} from '../services/adminAuthService'
import {
  adminCreateMemberApi,
  adminDeleteMemberApi,
  adminImpersonateMemberApi,
  adminListMembersApi,
  adminReviewMemberKycApi,
  adminUpdateMemberStatusApi,
  getMemberMeApi,
  loginMemberApi,
  registerMemberApi,
  resubmitMemberKycApi,
  updateMemberMeApi,
} from '../services/memberService'

const STORAGE_KEY = 'netgain_platform_state_v2'

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed.session?.role === 'superadmin' && !parsed.session?.token) {
        return { members: [], session: null, adminProfile: null, currentMember: null }
      }
      if (parsed.session?.role === 'member' && !parsed.session?.memberToken) {
        return { members: [], session: null, adminProfile: null, currentMember: null }
      }
      return {
        members: [],
        session: parsed.session || null,
        adminProfile: parsed.adminProfile || null,
        currentMember: parsed.currentMember || null,
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    members: [],
    session: null,
    adminProfile: null,
    currentMember: null,
  }
}

export function AppDataProvider({ children }) {
  const [state, setState] = useState(loadInitialState)
  const [membersLoading, setMembersLoading] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          session: state.session,
          adminProfile: state.adminProfile,
          currentMember: state.currentMember,
        }),
      )
    } catch {
      // ignore storage errors
    }
  }, [state.session, state.adminProfile, state.currentMember])

  const loginAsSuperAdmin = async (email, password) => {
    const res = await loginAdminApi({ email, password })
    setState((prev) => ({
      ...prev,
      adminProfile: res.admin,
      session: {
        role: 'superadmin',
        token: res.token,
        impersonatedByAdmin: false,
      },
    }))
    return res
  }

  const registerSuperAdmin = async (payload) => {
    const res = await registerAdminApi(payload)
    setState((prev) => ({
      ...prev,
      adminProfile: res.admin,
      session: {
        role: 'superadmin',
        token: res.token,
        impersonatedByAdmin: false,
      },
    }))
    return res
  }

  const fetchAdminProfile = useCallback(async () => {
    const token = state.session?.token
    if (!token) return null
    try {
      const res = await getAdminProfileApi(token)
      setState((prev) => ({
        ...prev,
        adminProfile: res.admin,
      }))
      return res.admin
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        setState((prev) => ({ ...prev, adminProfile: null, session: null }))
      }
      throw err
    }
  }, [state.session?.token])

  const fetchAdminMembers = useCallback(async () => {
    const token = state.session?.token
    if (!token) return []
    setMembersLoading(true)
    try {
      const res = await adminListMembersApi(token)
      setState((prev) => ({ ...prev, members: res.members || [] }))
      return res.members || []
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        setState((prev) => ({ ...prev, adminProfile: null, session: null }))
      }
      throw err
    } finally {
      setMembersLoading(false)
    }
  }, [state.session?.token])

  // Verify stored Super Admin JWT session on mount
  useEffect(() => {
    const token = state.session?.token
    if (state.session?.role !== 'superadmin' || !token) return undefined
    let active = true
    getAdminProfileApi(token)
      .then((res) => {
        if (active && res?.admin) {
          setState((prev) => ({ ...prev, adminProfile: res.admin }))
        }
      })
      .catch((err) => {
        if (active && (err.status === 401 || err.status === 403)) {
          setState((prev) => ({ ...prev, adminProfile: null, session: null }))
        }
      })
    return () => {
      active = false
    }
  }, [state.session?.role, state.session?.token])

  // Verify stored Member JWT session on mount
  useEffect(() => {
    const mToken = state.session?.memberToken
    if (state.session?.role !== 'member' || !mToken) return undefined
    let active = true
    getMemberMeApi(mToken)
      .then((res) => {
        if (active && res?.member) {
          setState((prev) => ({ ...prev, currentMember: res.member }))
        }
      })
      .catch((err) => {
        if (active && (err.status === 401 || err.status === 403) && !state.session?.impersonatedByAdmin) {
          setState((prev) => ({ ...prev, currentMember: null, session: null }))
        }
      })
    return () => {
      active = false
    }
  }, [state.session?.role, state.session?.memberToken, state.session?.impersonatedByAdmin])

  const saveAdminProfile = async (payload) => {
    const token = state.session?.token
    if (!token) throw new Error('Not authenticated')
    const res = await updateAdminProfileApi(token, payload)
    setState((prev) => ({
      ...prev,
      adminProfile: res.admin,
      session: res.token
        ? { ...prev.session, token: res.token }
        : prev.session,
    }))
    return res.admin
  }

  const changeAdminPassword = async (currentPassword, newPassword) => {
    const token = state.session?.token
    if (!token) throw new Error('Not authenticated')
    return changeAdminPasswordApi(token, { currentPassword, newPassword })
  }

  const registerMember = async (formData) => {
    const res = await registerMemberApi({
      fullName: formData.fullName,
      email: formData.email,
      mobile: formData.mobile,
      password: formData.password,
      dob: formData.dob,
      address: formData.address,
      city: formData.city,
      state: formData.state,
      pincode: formData.pincode,
      referralId: formData.referralId,
      placement: formData.placement,
      package: formData.package,
      pan: formData.pan,
      aadhaar: formData.aadhaar,
      bankName: formData.bankName,
      accountNo: formData.accountNo,
      ifsc: formData.ifsc,
      documentImage: formData.documentImage || '',
    })
    return res.member
  }

  const loginAsMember = async (emailOrId, password) => {
    const res = await loginMemberApi({ emailOrId, password })
    setState((prev) => ({
      ...prev,
      currentMember: res.member,
      session: {
        role: 'member',
        memberId: res.member.id,
        memberToken: res.token,
        impersonatedByAdmin: false,
      },
    }))
    return res
  }

  const loginMemberWithToken = useCallback(async (token, preloadedMember = null) => {
    if (!token) throw new Error('Missing member token.')
    if (preloadedMember) {
      setState((prev) => ({
        ...prev,
        currentMember: preloadedMember,
        session: {
          role: 'member',
          memberId: preloadedMember.id,
          memberToken: token,
          impersonatedByAdmin: false,
        },
      }))
      return preloadedMember
    }
    const res = await getMemberMeApi(token)
    if (!res?.member) throw new Error('Invalid member session.')
    setState((prev) => ({
      ...prev,
      currentMember: res.member,
      session: {
        role: 'member',
        memberId: res.member.id,
        memberToken: token,
        impersonatedByAdmin: false,
      },
    }))
    return res.member
  }, [])

  const impersonateMember = async (memberDbId) => {
    const token = state.session?.token
    if (!token) throw new Error('Admin authentication required.')
    const res = await adminImpersonateMemberApi(token, memberDbId)
    setState((prev) => ({
      ...prev,
      currentMember: res.member,
      session: {
        ...prev.session,
        role: 'member',
        memberId: res.member.id,
        memberToken: res.token,
        impersonatedByAdmin: true,
      },
    }))
    return res.member
  }

  const returnToSuperAdmin = () => {
    setState((prev) => ({
      ...prev,
      currentMember: null,
      session: {
        role: 'superadmin',
        token: prev.session?.token,
        impersonatedByAdmin: false,
      },
    }))
  }

  const logout = () => {
    setState({
      members: [],
      adminProfile: null,
      currentMember: null,
      session: null,
    })
  }

  const updateMember = async (memberId, patch) => {
    const mToken = state.session?.memberToken
    if (mToken && state.session?.role === 'member') {
      if (patch.kycStatus === 'Pending' && (patch.pan || patch.aadhaar)) {
        const res = await resubmitMemberKycApi(mToken, patch)
        setState((prev) => ({ ...prev, currentMember: res.member }))
        return res.member
      }
      const res = await updateMemberMeApi(mToken, patch)
      setState((prev) => ({ ...prev, currentMember: res.member }))
      return res.member
    }

    const token = state.session?.token
    if (token && patch.status) {
      const res = await adminUpdateMemberStatusApi(token, memberId, patch.status)
      setState((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m._id === memberId || m.id === memberId ? res.member : m,
        ),
      }))
      return res.member
    }
    return null
  }

  const addMemberByAdmin = async (payload) => {
    const token = state.session?.token
    if (!token) throw new Error('Not authenticated')
    const res = await adminCreateMemberApi(token, payload)
    setState((prev) => ({
      ...prev,
      members: [res.member, ...prev.members],
    }))
    return res.member
  }

  const approveMemberKyc = async (memberDbId) => {
    const token = state.session?.token
    if (!token) throw new Error('Not authenticated')
    const res = await adminReviewMemberKycApi(token, memberDbId, 'approve')
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m._id === memberDbId ? res.member : m)),
    }))
    return res.member
  }

  const rejectMemberKyc = async (memberDbId, reason = 'Document unclear, please resubmit.') => {
    const token = state.session?.token
    if (!token) throw new Error('Not authenticated')
    const res = await adminReviewMemberKycApi(token, memberDbId, 'reject', reason)
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m._id === memberDbId ? res.member : m)),
    }))
    return res.member
  }

  const deleteMemberByAdmin = async (memberDbId) => {
    const token = state.session?.token
    if (!token) throw new Error('Not authenticated')
    await adminDeleteMemberApi(token, memberDbId)
    setState((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m._id !== memberDbId),
    }))
  }

  const refreshCurrentMember = useCallback(async () => {
    const mToken = state.session?.memberToken
    if (!mToken) return null
    const res = await getMemberMeApi(mToken)
    if (res?.member) {
      setState((prev) => ({ ...prev, currentMember: res.member }))
      return res.member
    }
    return null
  }, [state.session?.memberToken])

  return (
    <AppDataContext.Provider
      value={{
        members: state.members,
        membersLoading,
        session: state.session,
        adminProfile: state.adminProfile,
        currentMember: state.currentMember,
        refreshCurrentMember,
        loginAsSuperAdmin,
        registerSuperAdmin,
        fetchAdminProfile,
        fetchAdminMembers,
        saveAdminProfile,
        changeAdminPassword,
        loginAsMember,
        loginMemberWithToken,
        impersonateMember,
        returnToSuperAdmin,
        logout,
        registerMember,
        updateMember,
        addMemberByAdmin,
        approveMemberKyc,
        rejectMemberKyc,
        deleteMemberByAdmin,
      }}
    >
      {children}
    </AppDataContext.Provider>
  )
}
