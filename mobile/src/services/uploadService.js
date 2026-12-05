import { getApiBaseUrl, getStoredToken, getFullMediaUrl } from '../config/api';

const getAuthToken = async () => {
  try {
    return await getStoredToken();
  } catch {
    return null;
  }
};

export const uploadService = {
  /**
   * Upload a profile picture (image file)
   * @param {object} fileAsset - from expo-image-picker result: { uri, mimeType, fileName }
   */
  async uploadProfilePic(fileAsset) {
    const token = await getAuthToken();
    const baseUrl = await getApiBaseUrl();
    const uri = fileAsset.uri;

    // Detect proper MIME type
    let mime = 'image/jpeg';
    if (fileAsset.mimeType && fileAsset.mimeType.includes('/')) {
      mime = fileAsset.mimeType;
    } else if (uri.toLowerCase().endsWith('.png')) {
      mime = 'image/png';
    } else if (uri.toLowerCase().endsWith('.webp')) {
      mime = 'image/webp';
    }

    const ext = mime === 'image/png' ? '.png' : mime === 'image/webp' ? '.webp' : '.jpg';
    let name = fileAsset.fileName || fileAsset.name;
    if (!name || !name.includes('.')) {
      name = `profile_${Date.now()}${ext}`;
    }

    const formData = new FormData();
    formData.append('profile_pic', {
      uri: uri,
      type: mime,
      name: name,
    });

    const res = await fetch(`${baseUrl}/uploads/profile-pic`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.message || 'Failed to upload profile picture');
    }

    const picPath = json?.data?.profile_pic;
    return getFullMediaUrl(picPath);
  },

  /**
   * Upload a doctor certificate (PDF or image)
   * @param {object} fileAsset - from expo-document-picker or expo-image-picker result
   */
  async uploadCertificate(fileAsset) {
    const token = await getAuthToken();
    const baseUrl = await getApiBaseUrl();
    const uri = fileAsset.uri;

    let mime = 'application/pdf';
    if (fileAsset.mimeType && fileAsset.mimeType.includes('/')) {
      mime = fileAsset.mimeType;
    } else if (uri.toLowerCase().endsWith('.jpg') || uri.toLowerCase().endsWith('.jpeg')) {
      mime = 'image/jpeg';
    } else if (uri.toLowerCase().endsWith('.png')) {
      mime = 'image/png';
    }

    const ext = mime === 'image/jpeg' ? '.jpg' : mime === 'image/png' ? '.png' : '.pdf';
    let name = fileAsset.name || fileAsset.fileName;
    if (!name || !name.includes('.')) {
      name = `cert_${Date.now()}${ext}`;
    }

    const formData = new FormData();
    formData.append('certificate', {
      uri: uri,
      type: mime,
      name: name,
    });

    const res = await fetch(`${baseUrl}/uploads/certificate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.message || 'Failed to upload certificate');
    }

    const certPath = json?.data?.certificate_url;
    return getFullMediaUrl(certPath);
  },
};
