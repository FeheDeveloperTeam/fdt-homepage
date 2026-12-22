import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import ScheduleImage from '../templates/ScheduleImage'
import CharGrab from './CharGrab'
import { getTemplate, siblingsOf } from '../templates/registry'
import { SIZES, buildView, sizeOf } from '../scheduleData'
import { copyImage, downloadBlob, renderPng } from '../exportImage'
import { GUEST_SAVE_LIMIT, MAKER_PATH, MEMBER_SAVE_LIMIT, SAVE_WINDOW_DAYS, claimSave, formatKst, saveRuleText } from '../account'
import { LoginButton } from './Premium'

// 요소 크기를 따라가며 다시 잰다.
function useBoxSize(ref) {
  const [box, setBox] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return box
}

const actionName = (kind) => (kind === 'copy' ? '복사' : kind === 'png2' ? '2배 고화질로 저장' : 'PNG로 저장')

const safeName = (text) => text.replace(/[\\/:*?"<>|\s]+/g, '_').replace(/_+/g, '_')

// 저장을 거절당했을 때(무료 저장을 이미 씀) 토스트 없이 이용권 창만 띄우려고 쓰는 표시
const LIMITED = Symbol('limited')

const LOCK = (
  <svg className="sm-lock" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M4 7h8v6.5H4zM5.8 7V5.2a2.2 2.2 0 0 1 4.4 0V7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
)

export default function Stage({ state, actions, account, onLimit, onPremium }) {
  const tpl = getTemplate(state.templateId)
  const size = sizeOf(state.size)
  const viewportRef = useRef(null)
  const imageRef = useRef(null)
  const box = useBoxSize(viewportRef)
  const [busy, setBusy] = useState('')
  const [toast, setToast] = useState(null)
  const [confirm, setConfirm] = useState(null) // 무료 저장 확인 창: 'png' | 'png2' | 'copy'
  const quota = account?.quota
  const unlimited = Boolean(account?.active || quota?.unlimited)
  const locked = !unlimited && quota?.canSave === false
  // 로그인 안 한 체험(7일에 1번)인지. 계정 상태를 불러오는 동안에는 로그인 기준 문구를 쓰지 않는다.
  const guest = !account?.loading && !account?.user
  const remaining = quota?.remaining ?? (guest ? GUEST_SAVE_LIMIT : MEMBER_SAVE_LIMIT)
  const kindName = guest ? '체험 저장' : '무료 저장'
  // 무료 계정 표시: 계정 상태를 다 불러온 뒤 이용권이 없을 때만(이용권 계정에 잠깐 보였다 사라지지 않게)
  const watermark = !unlimited && !account?.loading

  useEffect(() => {
    if (!toast) return undefined
    const t = setTimeout(() => setToast(null), toast.error ? 6000 : 2600)
    return () => clearTimeout(t)
  }, [toast])

  // 미리보기는 남는 칸 안에 꽉 차게 줄인다(여백 포함).
  const pad = box.w < 560 ? 12 : 36
  const scale = box.w && box.h ? Math.min((box.w - pad * 2) / size.w, (box.h - pad * 2) / size.h) : 0
  const shownW = Math.max(0, Math.floor(size.w * scale))
  const shownH = Math.max(0, Math.floor(size.h * scale))

  const makeBlob = (pixelRatio) =>
    renderPng(imageRef.current, { width: size.w, height: size.h, pixelRatio, fontKeys: !watermark ? tpl.fonts : [...new Set([...tpl.fonts, 'pretendard'])] })

  const fileName = (pixelRatio) => {
    const view = buildView(state)
    return `${safeName(`${state.name || '방송'}_방송일정표_${view.rangeShort}`)}${pixelRatio > 1 ? '@2x' : ''}.png`
  }

  const run = async (kind, task) => {
    if (busy) return
    setBusy(kind)
    try {
      await task()
    } catch (error) {
      if (error === LIMITED) return
      setToast({ error: true, text: error?.message || '이미지를 만들지 못했어요. 잠시 뒤 다시 해 주세요.' })
    } finally {
      setBusy('')
    }
  }

  // 그림을 다 만든 뒤 저장 한 번을 쓴다(만들다 실패하면 횟수가 줄지 않게). 무료 저장을 이미 썼으면 이용권 창을 띄운다.
  const claim = async () => {
    const result = await claimSave()
    if (result.quota) account.setQuota(result.quota)
    if (!result.ok) {
      onLimit?.()
      throw LIMITED
    }
  }

  const download = (pixelRatio) =>
    run(pixelRatio > 1 ? 'png2' : 'png', async () => {
      const blob = await makeBlob(pixelRatio)
      await claim()
      downloadBlob(blob, fileName(pixelRatio))
      setToast({ text: `PNG로 저장했어요 (${size.w * pixelRatio}×${size.h * pixelRatio})` })
    })

  const copy = () =>
    run('copy', async () => {
      await copyImage(
        (async () => {
          const blob = await makeBlob(1)
          await claim()
          return blob
        })(),
      )
      setToast({ text: '이미지를 복사했어요. 원하는 곳에 붙여 넣으세요.' })
    })

  const perform = (kind) => (kind === 'copy' ? copy() : download(kind === 'png2' ? 2 : 1))

  // 체험·무료 계정: 저장하기 전에 저장 한 번을 쓴다고 확인한다. 다 썼으면 바로 이용권 창(체험이면 로그인 안내).
  const request = (kind) => {
    if (busy) return
    // 비어 있는 자캐 자리(안내 실루엣)가 그대로 저장되지 않게 한다. 무료 저장 횟수도 쓰지 않는다.
    if (state.charSlot !== false && !state.char) {
      setToast({ error: true, text: '자캐 자리가 비어 있어요. 「정보」 탭의 「자캐」에서 그림을 넣거나 「자캐 없이」를 골라 주세요.' })
      return
    }
    if (locked) return onLimit?.()
    if (unlimited) return perform(kind)
    setConfirm(kind)
  }

  const siblings = siblingsOf(tpl.id)

  return (
    <section className="sm-stage" aria-label="일정표 미리보기와 저장">
      <div className="sm-stage-top">
        <div className="sm-seg" role="radiogroup" aria-label="이미지 크기" data-tour="size">
          {SIZES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={state.size === s.id}
              className={state.size === s.id ? 'is-on' : ''}
              onClick={() => actions.update({ size: s.id })}
              title={`${s.w}×${s.h} · ${s.hint}`}
            >
              <i className={`sm-ratio sm-ratio--${s.id}`} aria-hidden="true" />
              {s.label}
            </button>
          ))}
        </div>
        <span className="sm-stage-meta">
          {size.w}×{size.h} · {size.hint}
        </span>
      </div>

      <div className="sm-viewport" ref={viewportRef}>
        <div className="sm-canvas" style={{ width: shownW, height: shownH }}>
          <div className="sm-canvas-scale" style={{ transform: `scale(${scale})` }}>
            <ScheduleImage ref={imageRef} state={state} watermark={watermark} />
          </div>
          {state.charSlot !== false && state.char && <CharGrab imageRef={imageRef} state={state} size={size} scale={scale} update={actions.update} />}
        </div>
      </div>

      <div className="sm-stage-bottom">
        <div className="sm-current">
          <span className="sm-current-name">
            {tpl.name} <em>{tpl.paletteName}</em>
          </span>
          <div className="sm-swatches" role="radiogroup" aria-label="색 조합">
            {siblings.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={t.id === tpl.id}
                aria-label={`${t.paletteName} 색 조합`}
                title={t.paletteName}
                className={`sm-swatch${t.id === tpl.id ? ' is-on' : ''}`}
                style={{ '--a': t.swatch[0], '--b': t.swatch[1], '--c': t.swatch[2] }}
                onClick={() => actions.update({ templateId: t.id })}
              />
            ))}
          </div>
        </div>
        <div className="sm-export" data-tour="export">
          <button type="button" className="sm-btn sm-btn--ghost" onClick={() => request('copy')} disabled={Boolean(busy)}>
            {locked && LOCK}
            {busy === 'copy' ? '복사 중…' : '이미지 복사'}
          </button>
          <button type="button" className="sm-btn sm-btn--ghost" onClick={() => request('png2')} disabled={Boolean(busy)}>
            {locked && LOCK}
            {busy === 'png2' ? '만드는 중…' : '2배 고화질'}
          </button>
          <button type="button" className="sm-btn sm-btn--primary" onClick={() => request('png')} disabled={Boolean(busy)}>
            {locked ? (
              LOCK
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M12 3v12m0 0-5-5m5 5 5-5M4 19h16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            {busy === 'png' ? '만드는 중…' : 'PNG 저장'}
          </button>
        </div>
      </div>
      {!unlimited && (
        <div className="sm-save-note">
          {locked && guest ? (
            <span>
              체험 저장을 썼어요{quota?.nextAt && <> (다음 체험 저장 <b>{formatKst(quota.nextAt)}</b>부터)</>}. 디스코드로 로그인하면 <b>{SAVE_WINDOW_DAYS}일에 {MEMBER_SAVE_LIMIT}번</b> 저장할 수 있어요.
            </span>
          ) : locked ? (
            <span>
              이번 주 무료 저장을 다 썼어요. 다음 저장은 <b>{formatKst(quota?.nextAt)}</b>부터예요. 꾸미기는 계속할 수 있어요.
            </span>
          ) : guest ? (
            <span>
              로그인 없이 체험 중 · {saveRuleText(true)} 그림 귀퉁이에 작은 fehe.dev 표시가 들어가요.
            </span>
          ) : (
            <span>
              {saveRuleText(false)} 지금 <b>{remaining}번</b> 남았고, 그림 귀퉁이에 작은 fehe.dev 표시가 들어가요.
            </span>
          )}
          {guest ? (
            <LoginButton className="sm-save-premium" next={MAKER_PATH}>
              디스코드로 로그인
            </LoginButton>
          ) : (
            <button type="button" className="sm-save-premium" onClick={onPremium}>
              이용권 안내
            </button>
          )}
        </div>
      )}

      {confirm && (
        <div className="sm-confirm-back" onClick={() => setConfirm(null)}>
          <div className="sm-confirm" role="dialog" aria-modal="true" aria-labelledby="sm-confirm-title" onClick={(e) => e.stopPropagation()}>
            <h3 id="sm-confirm-title">{kindName}을 지금 쓸까요?</h3>
            <p>
              {guest ? (
                <>
                  로그인 없이 체험할 땐 <b>{SAVE_WINDOW_DAYS}일에 {GUEST_SAVE_LIMIT}번</b> 저장할 수 있어요. 지금 {actionName(confirm)}하면 다음 체험 저장은{' '}
                  <b>{formatKst(new Date(Date.now() + SAVE_WINDOW_DAYS * 86_400_000).toISOString())}</b>부터예요(디스코드로 로그인하면 {SAVE_WINDOW_DAYS}일에 {MEMBER_SAVE_LIMIT}번).
                </>
              ) : (
                <>
                  무료 계정은 <b>{SAVE_WINDOW_DAYS}일 동안 {MEMBER_SAVE_LIMIT}번</b> 저장할 수 있어요. 지금 {actionName(confirm)}하면 <b>{Math.max(0, remaining - 1)}번</b> 남아요.
                </>
              )}{' '}
              크기·날짜·글자를 한 번 더 확인해 주세요.
            </p>
            <div className="sm-confirm-actions">
              <button type="button" className="sm-btn sm-btn--ghost" onClick={() => setConfirm(null)}>
                조금 더 고칠게요
              </button>
              <button
                type="button"
                className="sm-btn sm-btn--primary"
                autoFocus
                onClick={() => {
                  const kind = confirm
                  setConfirm(null)
                  perform(kind)
                }}
              >
                저장하기
              </button>
            </div>
            <button
              type="button"
              className="sm-confirm-premium"
              onClick={() => {
                setConfirm(null)
                onPremium?.()
              }}
            >
              이용권이 있으면 횟수 제한 없이 저장할 수 있어요
            </button>
          </div>
        </div>
      )}

      <div className={`sm-toast${toast ? ' is-on' : ''}${toast?.error ? ' is-error' : ''}`} role="status" aria-live="polite">
        {toast?.text}
      </div>
    </section>
  )
}
