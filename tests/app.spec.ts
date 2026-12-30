import { test, expect, type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function mockSound(page: Page) {
  await page.addInitScript(() => {
    const synth: OscillatorNode[] = []
    Object.defineProperty(window, 'testSound', {
      value: (freqs: number[]) => {
        synth.forEach((o, i) => (o.frequency.value = freqs[i] ?? 0))
      },
    })
    navigator.mediaDevices.getUserMedia = async () => {
      const c = new AudioContext()
      const out = c.createMediaStreamDestination()
      const gain = c.createGain()
      gain.gain.value = 0.1
      gain.connect(out)
      for (let i = 0; i < 6; i++) {
        const s = c.createOscillator()
        s.frequency.value = i === 0 ? 110 : 0
        s.connect(gain)
        s.start()
        synth.push(s)
      }
      await c.resume()
      return out.stream
    }
  })
}
async function sound(page: Page, ...freqs: number[]) {
  await page.evaluate(
    (v) => (window as unknown as { testSound: (freqs: number[]) => void }).testSound(v),
    freqs,
  )
}
test('микрофон → A2, отклонение и хроматический F♯4', async ({ page }) => {
  await mockSound(page)
  await page.goto('/')
  await btn(page, 'Включить микрофон').click()
  await expect(page.locator('.stage')).toHaveClass(/tuned/)
  await expect(page.locator('.pitch')).toHaveText('A2')
  await expect(page.locator('.checked')).toHaveCount(1)
  await sound(page, 108)
  await expect(page.getByRole('status')).toContainText('Подтяните')
  await sound(page, 112)
  await expect(page.getByRole('status')).toContainText('Ослабьте')
  await btn(page, 'Хроматический').click()
  await sound(page, 369.994)
  await expect(page.locator('.pitch')).toHaveText('F♯4')
  await expect(page.locator('.stage')).toHaveClass(/tuned/)
  await btn(page, 'Выключить микрофон').click()
  await expect(btn(page, 'Включить микрофон')).toBeVisible()
})
test('отказ в разрешении оставляет доступным эталон', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('Denied', 'NotAllowedError')
    }
  })
  await page.goto('/')
  await btn(page, 'Включить микрофон').click()
  await expect(page.getByRole('status')).toContainText('Доступ к микрофону закрыт')
  await btn(page, 'Струна 1 · E4').click()
  await expect(page.locator('.frequency')).toContainText('329.63')
  await expect(page.getByRole('switch')).not.toBeChecked()
})
test('строй, капо, пользовательская настройка и сохранение', async ({ page }) => {
  await page.goto('/')
  await page.locator('.preset-list').getByText('Drop D').click()
  await expect(page.locator('.frequency')).toContainText('73.42')
  await page.getByText('Капо').click()
  await btn(page, '2').click()
  await expect(page.locator('.frequency')).toContainText('82.41')
  await btn(page, 'Свой строй').click()
  await page.getByPlaceholder('Мой строй').fill('Мой Drop')
  await page.getByLabel('Струна 6', { exact: true }).selectOption('36')
  await btn(page, 'Сохранить и выбрать').click()
  await page.reload()
  await expect(btn(page, 'Мой Drop')).toBeVisible()
  await expect(page.locator('.pitch')).toHaveText('C2')
  await page.getByText('Гитара · 6 струн').click()
  await btn(page, 'Гитара · 12 струн').click()
  await page.getByRole('dialog').getByText('Стандартный').click()
  await expect(page.locator('.string')).toHaveCount(12)
  await btn(page, 'Настройки').click()
  await page.getByLabel('Обозначение нот').selectOption('ru')
  await btn(page, 'Закрыть').click()
  await expect(page.locator('.pitch')).toHaveText('Ми2')
})
test('справочник, тренировка, метроном и импорт песни', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await btn(page, 'Аккорды').click()
  await page.getByLabel('Поиск аккорда').fill('Am7')
  await btn(page, 'Am7').click()
  await btn(page, 'Следующая позиция').click()
  await expect(page.locator('.card')).toContainText('Позиция 2')
  await btn(page, 'Укулеле').click()
  await btn(page, 'Послушать').click()
  await btn(page, 'Практика').click()
  await btn(page, 'По схеме').click()
  await btn(page, 'Am').click()
  await expect(btn(page, 'Следующий')).toBeVisible()
  await btn(page, 'Метроном').click()
  await btn(page, 'Старт').click()
  await expect(page.locator('.lit')).toHaveCount(1)
  await btn(page, 'Пауза').click()
  await btn(page, 'Песни').click()
  await btn(page, 'Добавить').click()
  await page.getByLabel('Название', { exact: true }).fill('Мой этюд')
  await page.locator('textarea').fill('[Am] такт [Em]')
  await btn(page, 'Сохранить').click()
  await page.getByText('Мой этюд').click()
  await btn(page, 'Увеличить тональность').click()
  await expect(page.locator('.chart')).toContainText('A♯m')
  await btn(page, 'Увеличить капо').click()
  await expect(page.locator('.chart')).toContainText('Am')
  expect(errors).toEqual([])
})
test('прокрутка следует за аккордом Am', async ({ page }) => {
  await mockSound(page)
  await page.goto('/')
  await btn(page, 'Песни').click()
  await page.getByText('Открытые аккорды').click()
  await btn(page, 'Следить за игрой').click()
  await expect(btn(page, 'Остановить')).toBeVisible()
  await sound(page, 110, 164.81, 220, 261.63, 329.63)
  await expect(page.locator('.chart [aria-current]')).toHaveText('C')
})
test('автономный HTML без сети и соседних файлов', async ({ page, context }) => {
  await context.setOffline(true)
  await mockSound(page)
  await page.goto(pathToFileURL(resolve('Tonika.html')).href)
  await expect(page.locator('.headstock img')).toHaveJSProperty('naturalWidth', 1024)
  await btn(page, 'Включить микрофон').click()
  await expect(page.locator('.pitch')).toHaveText('A2')
  await btn(page, 'Аккорды').click()
  await expect(page.locator('.card')).toContainText('Позиция 1')
})
test('установленная PWA работает без сети', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await expect(btn(page, 'Включить микрофон')).toBeVisible()
  await btn(page, 'Практика').click()
  await expect(btn(page, 'На слух')).toBeVisible()
})
test('разные экраны и видимость всех колков', async ({ page }) => {
  await page.goto('/')
  for (const [width, height] of [
    [320, 620],
    [390, 844],
    [720, 880],
    [860, 620],
    [1024, 768],
    [1120, 1000],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    const valid = await page.evaluate(() => {
      const box = document.querySelector('.instrument')!.getBoundingClientRect()
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        [...document.querySelectorAll('.string')].every((el) => {
          const r = el.getBoundingClientRect()
          return r.left > box.left && r.right < box.right && r.top > box.top && r.bottom < box.bottom
        })
      )
    })
    expect(valid, String(width)).toBe(true)
  }
})

test('проверка мензуры по октаве и изменение поправки отдельной струны', async ({ page }) => {
  await mockSound(page)
  await page.goto('/')
  await btn(page, 'Проверка мензуры').click()
  await page.getByRole('dialog').locator('select').selectOption('1')
  await page.getByRole('dialog').getByText('Включить микрофон').click()
  await page.getByText(/Зафиксировать/).click()
  await sound(page, 220)
  await page.getByText(/Зафиксировать/).click()
  await expect(page.getByText('Октава в пределах допуска.')).toBeVisible()
  await page.getByRole('dialog').getByText('Выключить микрофон').click()
  await btn(page, 'Закрыть').click()
  await btn(page, 'Свой строй').click()
  await page.getByPlaceholder('Мой строй').fill('Ниже на 10 центов')
  await page.getByText('Сдвиг в центах').click()
  await page.getByLabel('Центы 6').fill('-10')
  await btn(page, 'Сохранить и выбрать').click()
  await expect(page.locator('.frequency')).toContainText('81.93')
})
