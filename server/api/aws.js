const router = require('express').Router()
const {Graph, Dataset} = require('../db/models')
const {AWS_KEY, AWS_SECRET, AWS_BUCKET} = process.env || require('../../secrets')
const AWS = require('aws-sdk')
const {requireUser, requireOwnership} = require('./access')

AWS.config.update({
  accessKeyId: AWS_KEY,
  secretAccessKey: AWS_SECRET,
  region: 'us-east-2'
})

const s3 = new AWS.S3({apiVersion: '2006-03-01'})

module.exports = router

router.get('/graph/:graphId', async (req, res, next) => {
  try {
    const user = requireUser(
      req.user,
      'You must be logged in to access a graph image'
    )
    const {graphId} = req.params
    const graph = await Graph.findOne({where: {graphId}})

    requireOwnership(graph, user, 'graph')

    const result = await s3.getObject({Bucket: AWS_BUCKET, Key: graphId}).promise()
    res.json(JSON.parse(result.Body))
  } catch (err) {
    next(err)
  }
})

router.post('/graph/:graphId', async (req, res, next) => {
  try {
    const user = requireUser(req.user, 'Please log in to save graph images')
    const {graphId} = req.params
    const {svgBlob} = req.body
    const graph = await Graph.findOne({where: {graphId}})

    requireOwnership(graph, user, 'graph')

    await s3
      .putObject({
        Bucket: AWS_BUCKET,
        Key: graphId,
        Body: JSON.stringify({svgBlob})
      })
      .promise()

    res.status(200).send(graphId)
  } catch (err) {
    next(err)
  }
})

router.get('/:awsId', async (req, res, next) => {
  try {
    const user = requireUser(
      req.user,
      'You must be logged in to access a dataset'
    )
    const {awsId} = req.params
    const dataset = await Dataset.findOne({where: {awsId}})

    requireOwnership(dataset, user, 'dataset')

    const result = await s3.getObject({Bucket: AWS_BUCKET, Key: awsId}).promise()
    const parsedDataset = JSON.parse(result.Body)
    parsedDataset.awsId = awsId
    res.json(parsedDataset)
  } catch (err) {
    next(err)
  }
})
