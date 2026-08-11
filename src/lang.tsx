import { createContext, useContext } from 'react'
import { translate, type Lang } from './i18n'

export interface LangValue {
  lang: Lang
  t: (key: string, params?: Record<string, string | number>) => string
}

export const LangContext = createContext<LangValue>({
  lang: 'en',
  t: (k, p) => translate('en', k, p),
})

export const useT = () => useContext(LangContext)
