import { forwardRef, useState } from 'react'
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native'
import { ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons'
import { colors, font, radius } from '../theme'
import Icon from './Icon'
import Txt from './Txt'

interface FieldProps extends TextInputProps {
  error?: string
  secret?: boolean
}

const Field = forwardRef<TextInputInstance, FieldProps>(function Field({ error, secret, style, multiline, ...rest }, ref) {
  const [hidden, setHidden] = useState(true)
  const [focused, setFocused] = useState(false)
  return (
    <View style={styles.wrap}>
      <View>
        <TextInput
          ref={ref}
          {...rest}
          multiline={multiline}
          secureTextEntry={secret && hidden}
          placeholderTextColor={colors.faint}
          selectionColor="#fff"
          onFocus={(event) => {
            setFocused(true)
            rest.onFocus?.(event)
          }}
          onBlur={(event) => {
            setFocused(false)
            rest.onBlur?.(event)
          }}
          style={[
            styles.input,
            multiline && styles.multiline,
            secret && styles.secret,
            focused && styles.focused,
            Boolean(error) && styles.invalid,
            style,
          ]}
        />
        {secret && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Құпиясөзді көрсету' : 'Құпиясөзді жасыру'}
            onPress={() => setHidden((value) => !value)}
            style={styles.eye}
          >
            <Icon icon={hidden ? ViewIcon : ViewOffSlashIcon} color={colors.muted} />
          </Pressable>
        )}
      </View>
      {error ? (
        <Txt size={13} color={colors.dangerText} style={styles.hint}>
          {error}
        </Txt>
      ) : null}
    </View>
  )
})

export default Field

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  input: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.glass,
    color: colors.text,
    fontFamily: font.regular,
    fontSize: 16,
  },
  multiline: { height: 130, paddingTop: 14, textAlignVertical: 'top' },
  secret: { paddingRight: 52 },
  focused: { borderColor: 'rgba(255,255,255,0.45)' },
  invalid: { borderColor: 'rgba(255,92,92,0.8)' },
  eye: { position: 'absolute', right: 6, top: 6, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  hint: { paddingLeft: 4 },
})
