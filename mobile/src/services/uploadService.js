import { Platform } from 'react-native';
import { getApiBaseUrl, getStoredToken, getFullMediaUrl, getFriendlyErrorMessage } from '../config/api';

const getAuthToken = async () => {
  try {
    return await getStoredToken();
  } catch {
    return null;
  }
};

/**
 * Upload a file using XMLHttpRequest on native (avoids RN 0.88 fetch FormDataPart bug)
 * and Blob + fetch on web.
 */
const uploadMultipart = async (url, token, fieldName, fileAsset, defaultMime, defaultPrefix) => {
  const uri = fileAsset.uri;

  let mime = defaultMime;
  if (fileAsset.mimeType && fileAsset.mimeType.includes('/')) {
    mime = fileAsset.mimeType;
  } else if (uri.toLowerCase().endsWith('.png')) {
    mime = 'image/png';
  } else if (uri.toLowerCase().endsWith('.webp')) {
    mime = 'image/webp';
  } else if (uri.toLowerCase().endsWith('.jpg') || uri.toLowerCase().endsWith('.jpeg')) {
    mime = 'image/jpeg';
  } else if (uri.toLowerCase().endsWith('.pdf')) {
    mime = 'application/pdf';
  }

  const ext =
    mime === 'image/png'
      ? '.png'
      : mime === 'image/webp'
      ? '.webp'
      : mime === 'application/pdf'
      ? '.pdf'
      : '.jpg';

  let name = fileAsset.fileName || fileAsset.name;
  if (!name || !name.includes('.')) {
    name = `${defaultPrefix}_${Date.now()}${ext}`;
  }

  if (Platform.OS === 'web') {
    const formData = new FormData();
    const blobResp = await fetch(uri);
    const blob = await blobResp.blob();
    formData.append(fieldName, blob, name);

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(
        getFriendlyErrorMessage(
          { message: json?.message, status: res.status },
          'Could not upload file. Please try again.'
        )
      );
    }
    return json;
  }

  // Native (Android / iOS): XMLHttpRequest handles React Native { uri, type, name } reliably
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.timeout = 30000;

    xhr.onload = () => {
      let json = null;
      try {
        json = JSON.parse(xhr.responseText);
      } catch (_) {}

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(json);
      } else {
        reject(
          new Error(
            getFriendlyErrorMessage(
              { message: json?.message, status: xhr.status },
              'Could not upload file. Please try again with a file under 5 MB.'
            )
          )
        );
      }
    };

    xhr.onerror = () => {
      reject(new Error('Unable to connect to the server. Please check your internet connection and try again.'));
    };

    xhr.ontimeout = () => {
      reject(new Error('The upload took too long. Please try again with a smaller file.'));
    };

    const formData = new FormData();
    formData.append(fieldName, {
      uri: Platform.OS === 'android' ? uri : uri.replace('file://', ''),
      type: mime,
      name: name,
    });

    xhr.send(formData);
  });
};

export const uploadService = {
  /**
   * Upload a profile picture (image file)
   * @param {object} fileAsset - from expo-image-picker result: { uri, mimeType, fileName }
   */
  async uploadProfilePic(fileAsset) {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Your session has expired. Please sign in again to upload a photo.');
    }
    const baseUrl = await getApiBaseUrl();
    const json = await uploadMultipart(
      `${baseUrl}/uploads/profile-pic`,
      token,
      'profile_pic',
      fileAsset,
      'image/jpeg',
      'profile'
    );
    const picPath = json?.data?.profile_pic;
    return getFullMediaUrl(picPath);
  },

  /**
   * Upload a doctor certificate (PDF or image)
   * @param {object} fileAsset - from expo-document-picker or expo-image-picker result
   */
  async uploadCertificate(fileAsset) {
    const token = await getAuthToken();
    if (!token) {
      throw new Error('Your session has expired. Please sign in again to upload your certificate.');
    }
    const baseUrl = await getApiBaseUrl();
    const json = await uploadMultipart(
      `${baseUrl}/uploads/certificate`,
      token,
      'certificate',
      fileAsset,
      'application/pdf',
      'cert'
    );
    const certPath = json?.data?.certificate_url;
    return getFullMediaUrl(certPath);
  },
};
