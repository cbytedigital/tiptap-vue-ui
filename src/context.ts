import type { Editor } from '@tiptap/core'
import type { ImageErrorHandler, ImageUpload } from './core/image'
import { computed, inject, provide, ref, toValue, type Component, type ComputedRef, type InjectionKey, type MaybeRefOrGetter, type Ref } from 'vue'

export type ColorScheme = 'light' | 'dark'

export interface TtvComponents {
  Button: Component
  Separator: Component
}

export interface SourceView {
  isOpen: Readonly<Ref<boolean>>
  canToggle: Readonly<Ref<boolean>>
  toggle: () => void
}

const EditorKey: InjectionKey<ComputedRef<Editor | undefined>> = Symbol('ttv-editor')
const ComponentsKey: InjectionKey<ComputedRef<Partial<TtvComponents>>> = Symbol('ttv-components')
const ColorSchemeKey: InjectionKey<ComputedRef<ColorScheme>> = Symbol('ttv-color-scheme')
const ImageUploadKey: InjectionKey<ComputedRef<ImageUpload | undefined>> = Symbol('ttv-image-upload')
const ImageErrorKey: InjectionKey<ImageErrorHandler> = Symbol('ttv-image-error')
const ImageUploadCountKey: InjectionKey<Ref<number>> = Symbol('ttv-image-upload-count')
const SourceViewKey: InjectionKey<SourceView> = Symbol('ttv-source-view')

export const provideTiptapEditor = (editor: MaybeRefOrGetter<Editor | undefined>) =>
  provide(EditorKey, computed(() => toValue(editor)))

export const useTiptapEditor = (editor?: MaybeRefOrGetter<Editor | undefined>) => {
  const injected = inject(EditorKey, undefined)

  return computed(() => toValue(editor) ?? injected?.value)
}

export const provideTtvComponents = (components: MaybeRefOrGetter<Partial<TtvComponents> | undefined>) => {
  const parent = inject(ComponentsKey, undefined)

  provide(ComponentsKey, computed(() => ({ ...parent?.value, ...toValue(components) })))
}

export const useTtvComponentOverrides = () => inject(ComponentsKey, undefined)

export const provideColorScheme = (scheme: MaybeRefOrGetter<ColorScheme>) =>
  provide(ColorSchemeKey, computed(() => toValue(scheme)))

export const useColorScheme = () => inject(ColorSchemeKey, computed(() => 'light' as const))

export const provideImageUpload = (upload: MaybeRefOrGetter<ImageUpload | undefined>) =>
  provide(ImageUploadKey, computed(() => toValue(upload)))

export const useProvidedImageUpload = () => inject(ImageUploadKey, undefined)

export const provideImageError = (onError: ImageErrorHandler) => provide(ImageErrorKey, onError)

export const useProvidedImageError = () => inject(ImageErrorKey, undefined)

/** The number of images that image buttons are uploading, for the source view, which would lose them. */
export const provideImageUploadCount = (count: Ref<number>) => provide(ImageUploadCountKey, count)

export const useImageUploadCount = () => inject(ImageUploadCountKey, () => ref(0), true)

export const provideSourceView = (view: SourceView) => provide(SourceViewKey, view)

export const useSourceView = () => inject(SourceViewKey, undefined)
