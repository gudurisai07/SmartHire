import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { apiFetch, responseErrorMessage } from '@/lib/api';
import { colors } from '@/constants/theme';

type ProfileAvatarProps = {
  photoPath: string | null | undefined;
  photoEndpoint: string;
  name: string;
  size: number;
  onPress?: () => void;
  onLoadError?: (message: string) => void;
};

function blobToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Could not display the profile photo.'));
        return;
      }
      resolve(reader.result);
    };
    reader.onerror = () => reject(reader.error || new Error('Could not load the profile photo.'));
    reader.readAsDataURL(blob);
  });
}

export function ProfileAvatar({
  photoPath,
  photoEndpoint,
  name,
  size,
  onPress,
  onLoadError,
}: ProfileAvatarProps) {
  const [loadedPhoto, setLoadedPhoto] = useState<{ path: string; uri: string | null } | null>(null);
  const photoUri = loadedPhoto && loadedPhoto.path === photoPath ? loadedPhoto.uri : null;

  useEffect(() => {
    let active = true;
    if (!photoPath) return () => { active = false; };

    apiFetch(photoEndpoint)
      .then(async (response) => {
        if (response.status === 404) return null;
        if (!response.ok) throw new Error(await responseErrorMessage(response));
        return blobToDataUri(await response.blob());
      })
      .then((uri) => {
        if (active) setLoadedPhoto({ path: photoPath, uri });
      })
      .catch((reason: unknown) => {
        if (!active) return;
        const message = reason instanceof Error ? reason.message : 'Could not load the profile photo.';
        setLoadedPhoto({ path: photoPath, uri: null });
        onLoadError?.(message);
      });

    return () => { active = false; };
  }, [onLoadError, photoEndpoint, photoPath]);

  const initial = name.trim().charAt(0).toUpperCase() || 'S';
  const avatar = (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      {photoUri ? (
        <Image
          accessibilityLabel={`${name || 'User'} profile photo`}
          onError={() => {
            setLoadedPhoto({ path: photoPath || '', uri: null });
            onLoadError?.('Could not display the saved profile photo. Upload it again from Profile.');
          }}
          resizeMode="cover"
          source={{ uri: photoUri }}
          style={styles.image}
        />
      ) : (
        <Text style={[styles.initial, { fontSize: size * 0.38 }]}>{initial}</Text>
      )}
    </View>
  );

  if (!onPress) return avatar;
  return (
    <Pressable
      accessibilityLabel="Open profile"
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => (pressed ? styles.pressed : undefined)}
    >
      {avatar}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.limeSoft,
  },
  image: { width: '100%', height: '100%' },
  initial: { color: colors.green, fontWeight: '900' },
  pressed: { opacity: 0.75, transform: [{ scale: 0.97 }] },
});
