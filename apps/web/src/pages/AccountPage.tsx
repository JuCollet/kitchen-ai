import { type FormEvent, type ReactNode, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import mochiAvif from '@/assets/mochi-wave.avif'
import mochiPng from '@/assets/mochi-wave.png'
import {
  api,
  ApiError,
  householdNameSchema,
  type Invitation,
  type Me,
  type Member,
} from '@/lib/api'
import {
  deletePasskey,
  forgetPasskeyOnThisDevice,
  listPasskeys,
  passkeyIdOnThisDevice,
  PasskeyRegistrationError,
  type PasskeyRegistrationOutcome,
  passkeysSupported,
  registerPasskey,
} from '@/lib/passkeys'
import { takePendingInvitation } from '@/lib/pendingInvitation'
import { takeReturnPath } from '@/lib/returnAfterSignIn'
import { ActivityCard } from './ActivityCard'
import { ConnectAiCard } from './ConnectAiCard'
import { LogoLink } from './PageShell'

export function AccountPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [me, setMe] = useState<Me | null>(null)
  const [failed, setFailed] = useState(false)
  // Incremented to load the account again (after creating a household).
  const [version, setVersion] = useState(0)

  useEffect(() => {
    api.me().then(
      (loaded) => {
        // Back from Google sign-in with an invitation to accept.
        const pending = loaded.household ? null : takePendingInvitation()
        // Back from signing in to open a shopping list from an AI app.
        const back = loaded.household ? takeReturnPath() : null
        if (pending) navigate(`/join#${pending}`)
        else if (back) navigate(back, { replace: true })
        else setMe(loaded)
      },
      (error: unknown) => {
        if (error instanceof ApiError && error.status === 401) navigate('/sign-in')
        else setFailed(true)
      },
    )
  }, [navigate, version])

  const [signOutFailed, setSignOutFailed] = useState(false)

  // Never pretend: if the server did not end the session, the person must know they are still
  // signed in.
  async function signOut() {
    try {
      await api.signOut()
      navigate('/')
    } catch {
      setSignOutFailed(true)
    }
  }

  if (failed) return <ErrorPage />
  if (!me)
    return (
      <AccountShell>
        <p className="text-muted-foreground">{t('common.loading')}</p>
      </AccountShell>
    )

  return (
    <AccountShell
      action={
        <Button variant="ghost" size="sm" onClick={() => void signOut()}>
          {t('account.signOut')}
        </Button>
      }
    >
      {signOutFailed && (
        <Alert variant="destructive">
          <AlertDescription>{t('account.signOutFailed')}</AlertDescription>
        </Alert>
      )}
      <Greeting name={me.user.displayName} email={me.user.email} />
      {me.household ? (
        <HouseholdCard name={me.household.name} />
      ) : (
        <CreateHouseholdCard onCreated={() => setVersion((current) => current + 1)} />
      )}
      <ConnectAiCard />
      <div className="grid gap-5 sm:grid-cols-2">
        <HealthDataCard />
        <PasskeyCard />
      </div>
      <ActivityCard />
    </AccountShell>
  )
}

/**
 * The account page's own frame, wider than the other pages: the logo and an optional action
 * (signing out) at the top, then the cards, left-aligned.
 */
function AccountShell({ action, children }: { action?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-svh">
      <header className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 pt-6 sm:px-6 sm:pt-10">
        <LogoLink />
        {action}
      </header>
      <main className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  )
}

/**
 * A yellow welcome, Mochi waving on the right: centred in the panel on phones; on wide screens
 * standing at the bottom, the top of its head a little over the panel's edge (the panel leaves it
 * room above).
 */
function Greeting({ name, email }: { name: string; email: string }) {
  const { t } = useTranslation()
  const firstName = name.trim().split(/\s+/)[0] || name
  return (
    <section className="relative mt-6 rounded-3xl bg-yellow px-6 py-8 sm:mt-8 sm:px-10 sm:py-10">
      <div className="relative max-w-[60%]">
        <p className="text-sm font-semibold">{t('account.title')}</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t('account.greeting', { name: firstName })}
        </h1>
        <p className="mt-2 text-sm break-all text-ink/70">{email}</p>
      </div>
      <picture className="pointer-events-none absolute top-1/2 right-4 w-32 -translate-y-1/2 sm:top-auto sm:right-10 sm:bottom-4 sm:w-48 sm:translate-y-0">
        <source srcSet={mochiAvif} type="image/avif" />
        <img src={mochiPng} alt="" className="h-auto w-full" width={560} height={496} />
      </picture>
    </section>
  )
}

/** Consent for health data: given or withdrawn here, never by an AI. Withdrawing erases them. */
function HealthDataCard() {
  const { t } = useTranslation()
  const [consent, setConsent] = useState<boolean | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    api.healthDataConsent().then(setConsent, () => setFailed(true))
  }, [])

  async function change(value: boolean) {
    try {
      setConsent(await api.setHealthDataConsent(value))
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('account.healthDataTitle')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {consent !== null && (
          <>
            <p className="text-sm">
              {t(consent ? 'account.healthDataOn' : 'account.healthDataOff')}
            </p>
            <Button variant="outline" className="self-start" onClick={() => void change(!consent)}>
              {t(consent ? 'account.withdrawHealthData' : 'account.allowHealthData')}
            </Button>
          </>
        )}
        {failed && (
          <Alert variant="destructive">
            <AlertDescription>{t('common.error')}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}

function ErrorPage() {
  const { t } = useTranslation()
  return (
    <AccountShell>
      <h1 className="text-3xl font-extrabold tracking-tight">{t('account.title')}</h1>
      <Alert variant="destructive">
        <AlertDescription>{t('common.error')}</AlertDescription>
      </Alert>
    </AccountShell>
  )
}

function CreateHouseholdCard({ onCreated }: { onCreated: () => void }) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = householdNameSchema.safeParse(name)
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'required')
      return
    }
    setValidationError(null)
    try {
      await api.createHousehold(parsed.data)
      onCreated()
    } catch {
      setFailed(true)
    }
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <p className="text-lg font-semibold">{t('account.noHousehold')}</p>
        <form className="flex flex-col gap-2" onSubmit={(event) => void submit(event)}>
          <Label htmlFor="household-name">{t('account.householdName')}</Label>
          <Input
            id="household-name"
            value={name}
            maxLength={100}
            aria-invalid={validationError !== null}
            onChange={(event) => setName(event.target.value)}
          />
          {validationError && (
            <p className="text-sm text-destructive">{t(`validation.${validationError}`)}</p>
          )}
          <Button type="submit" className="mt-2 self-start">
            {t('account.createHousehold')}
          </Button>
        </form>
        {failed && (
          <Alert variant="destructive">
            <AlertDescription>{t('common.error')}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}

function HouseholdCard({ name }: { name: string }) {
  const { t, i18n } = useTranslation()
  const [members, setMembers] = useState<Member[]>([])
  const [invitation, setInvitation] = useState<Invitation | null>(null)
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    api.members().then(setMembers, () => setFailed(true))
  }, [])

  async function invite() {
    try {
      setInvitation(await api.createInvitation())
      setCopied(false)
    } catch {
      setFailed(true)
    }
  }

  // The token is in the fragment (#): browsers never send it to any server, so it cannot end
  // up in access logs.
  const link = invitation ? `${window.location.origin}/join#${invitation.token}` : null

  async function copy() {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('account.household', { name })}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div>
          <h2 className="mb-2 text-sm font-semibold text-muted-foreground">
            {t('account.members')}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {members.map((member) => (
              <li
                key={member.userId}
                className="flex items-center gap-2 rounded-full bg-white py-1 pr-4 pl-1 text-sm"
              >
                <span
                  aria-hidden
                  className="flex size-8 items-center justify-center rounded-full bg-yellow font-bold"
                >
                  {member.displayName.trim().charAt(0).toUpperCase()}
                </span>
                <span className="font-semibold">{member.displayName}</span>
                <span className="text-muted-foreground">({t(`account.roles.${member.role}`)})</span>
              </li>
            ))}
          </ul>
        </div>
        <Button variant="outline" className="self-start" onClick={() => void invite()}>
          {t('account.invite')}
        </Button>
        {invitation && link && (
          <div className="flex flex-col gap-2">
            <p className="text-sm">
              {t('account.inviteLink', {
                date: new Date(invitation.expiresAt).toLocaleDateString(i18n.language),
              })}
            </p>
            <div className="flex gap-2">
              <Input readOnly value={link} aria-label={t('account.invite')} />
              {/* Small: as tall as the field beside it. */}
              <Button size="sm" onClick={() => void copy()}>
                {copied ? t('account.copied') : t('account.copy')}
              </Button>
            </div>
          </div>
        )}
        {failed && (
          <Alert variant="destructive">
            <AlertDescription>{t('common.error')}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}

/**
 * This browser's passkey: added here when there is none, else removed here. "This browser"
 * because the home page signs in with the passkey this browser remembers (passkeyIdOnThisDevice);
 * a passkey of the account that this browser does not know about is not shown.
 */
export function PasskeyCard() {
  const { t } = useTranslation()
  const supported = passkeysSupported()
  // undefined while checking with the server, null when this browser has no passkey of the account.
  const [onDevice, setOnDevice] = useState<string | null | undefined>(() =>
    supported && passkeyIdOnThisDevice() ? undefined : null,
  )
  const [status, setStatus] = useState<
    'idle' | 'added' | 'deleted' | 'deleteFailed' | PasskeyRegistrationOutcome
  >('idle')

  useEffect(() => {
    const remembered = passkeyIdOnThisDevice()
    if (!supported || !remembered) return
    listPasskeys().then(
      (passkeys) => {
        if (passkeys.some((passkey) => passkey.id === remembered)) setOnDevice(remembered)
        else {
          // Removed from the account elsewhere: this browser forgets it too.
          forgetPasskeyOnThisDevice()
          setOnDevice(null)
        }
      },
      () => setOnDevice(null),
    )
  }, [supported])

  async function add() {
    setStatus('idle')
    try {
      await registerPasskey(`Mochi ${new Date().toISOString().slice(0, 10)}`)
      setStatus('added')
      setOnDevice(passkeyIdOnThisDevice())
    } catch (error) {
      setStatus(error instanceof PasskeyRegistrationError ? error.outcome : 'failed')
    }
  }

  async function remove(credentialId: string) {
    setStatus('idle')
    try {
      await deletePasskey(credentialId)
      setOnDevice(null)
      setStatus('deleted')
    } catch {
      setStatus('deleteFailed')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('account.passkeyTitle')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!supported && <p className="text-sm">{t('account.passkeyUnsupported')}</p>}
        {supported && onDevice && (
          <>
            <p className="text-sm text-muted-foreground">{t('account.passkeyOnDevice')}</p>
            <Button variant="outline" className="self-start" onClick={() => void remove(onDevice)}>
              {t('account.deletePasskey')}
            </Button>
          </>
        )}
        {supported && onDevice === null && (
          <>
            <p className="text-sm text-muted-foreground">{t('account.passkeyIntro')}</p>
            <Button variant="outline" className="self-start" onClick={() => void add()}>
              {t('account.addPasskey')}
            </Button>
          </>
        )}
        {status === 'added' && <p className="text-sm">{t('account.passkeyAdded')}</p>}
        {status === 'deleted' && <p className="text-sm">{t('account.passkeyDeleted')}</p>}
        {status === 'exists' && <p className="text-sm">{t('account.passkeyExists')}</p>}
        {status === 'cancelled' && (
          <p className="text-sm text-muted-foreground">{t('account.passkeyCancelled')}</p>
        )}
        {(status === 'failed' || status === 'deleteFailed') && (
          <Alert variant="destructive">
            <AlertDescription>
              {t(status === 'failed' ? 'account.passkeyFailed' : 'account.passkeyDeleteFailed')}
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}
