const { default: axios } = require('axios')
const FormData = require('form-data')
const { firebase } = require('../config/firebase')
const MAX_UPLOAD_FILE_SIZE = 10 * 1024 * 1024 // 10MB

/**
 *
 * @description Uploads a file to Firebase Storage.
 * @param {{
 *  buffer: Buffer,
 *  fileContent: string,
 *  filePath: string
 * }} param0
 * @returns
 */
async function uploadFile ({
  buffer = null,
  fileContent = null,
  filePath = null
} = {}) {
  if (!buffer && !fileContent) {
    throw new Error('Buffer or fileContent must be provided')
  }

  if (!filePath) {
    throw new Error('Filename must be provided')
  }

  if (fileContent) {
    buffer = Buffer.from(fileContent, 'utf8')
  }

  const contentLength = buffer.length
  if (!contentLength) {
    throw new Error('Buffer is empty')
  }

  if (contentLength > MAX_UPLOAD_FILE_SIZE) {
    throw new Error('File size exceeds 10MB')
  }

  // QSM-1914: a função upload-to-storage passa a exigir o token do usuário.
  const user = firebase.auth().currentUser
  if (!user) {
    throw new Error('Faça login (qt login) antes de enviar a extensão')
  }
  const token = await user.getIdToken()

  try {
    const body = new FormData()
    body.append('file', buffer, {
      filename: filePath
    })

    const response = await axios.post(
      'https://us-central1-beyond-quoti.cloudfunctions.net/upload-to-storage',
      body, // Send buffer directly as request body
      {
        headers: {
          ...body.getHeaders(),
          Authorization: `Bearer ${token}`,
          'x-filepath': filePath
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      }
    )

    return response
  } catch (error) {
    console.error('❌ Upload failed:', error.response?.data || error.message)
    throw error
  }
}

module.exports = {
  uploadFile
}
