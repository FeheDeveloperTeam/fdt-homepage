import { useEffect, useState } from 'react'
import { kstParts } from '../../utility/Suneung/suneungDates'
import styles from './NightSign.module.css'

// 운영 시간: 평일 19:00 - 24:00 (한국 시간, 주말 제외)
function isOpen(now) {
  const { weekday, hours } = kstParts(now)
  return weekday >= 1 && weekday <= 5 && hours >= 19
}

// 운영 시간을 알려 주는 네온 간판. 운영 시간에는 불이 켜진다.
export default function NightSign({ className = '' }) {
  const [open, setOpen] = useState(() => isOpen(Date.now()))

  useEffect(() => {
    const id = setInterval(() => setOpen(isOpen(Date.now())), 30000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className={`${styles.sign} ${open ? styles.on : ''} ${className}`}>
      <span className={styles.state}>{open ? '열려 있어요' : '지금은 쉬어요'}</span>
      <span className={styles.hours}>평일 19:00 - 24:00 (주말 제외)</span>
    </div>
  )
}
