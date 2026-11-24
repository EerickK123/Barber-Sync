import { PropsWithChildren } from 'react';
import { KeyboardAvoidingViewProps, StyleProp, ViewStyle } from 'react-native';
import { Edge } from 'react-native-safe-area-context';

export type ScreenLayoutPadding = 'none' | 'sm' | 'md' | 'lg';

export interface BaseLayoutProps extends PropsWithChildren {
  /** Activa el ScrollView con flexGrow para pantallas largas o formularios */
  scrollable?: boolean;
  /** Activa el manejo inteligente de teclado (recomendado cuando hay inputs) */
  keyboard?: boolean;
  /** Bordes seguros a respetar. Por defecto ['top', 'bottom']. Si usas Tabs, pasa ['top'] */
  edges?: Edge[];
  /** Padding horizontal interno */
  padding?: ScreenLayoutPadding;
  /** Color de fondo opcional (si no se pasa, usa el del tema o clase NativeWind) */
  backgroundColor?: string;
  /** Offset extra si tienes un header fijo encima */
  keyboardOffset?: number;
  /** Comportamiento manual del teclado si requieres sobrescribir el default por OS */
  keyboardBehavior?: KeyboardAvoidingViewProps['behavior'];
  /** Clases extra de NativeWind para el contenedor principal */
  className?: string;
  /** Estilos extra para el contentContainer del scroll o vista interna */
  contentContainerStyle?: StyleProp<ViewStyle>;
}