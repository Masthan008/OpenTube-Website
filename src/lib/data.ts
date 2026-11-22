const base: string = import.meta.env.VITE_DATA_URL || '/data/'

export const DATA_URL = base.endsWith('/') ? base : `${base}/`

export function dataUrl(file: string) {
    return `${DATA_URL}${file}`
}
