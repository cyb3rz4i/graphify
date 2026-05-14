const router = require('express').Router()
const {Graph, YAxis, Dataset} = require('../db/models')
const {AWS_KEY, AWS_SECRET, AWS_BUCKET} =
  process.env || require('../../secrets')
const AWS = require('aws-sdk')
const {getDatasetFromS3} = require('../utils')
const crypto = require('crypto')
const {
  createHttpError,
  requireUser,
  requireOwnership
} = require('./access')

AWS.config.update({
  accessKeyId: AWS_KEY,
  secretAccessKey: AWS_SECRET,
  region: 'us-east-2'
})

const s3 = new AWS.S3({apiVersion: '2006-03-01'})

const normalizeYAxes = yAxis => {
  if (Array.isArray(yAxis)) return yAxis.filter(Boolean)
  if (!yAxis) return []
  return [yAxis]
}

const getGraphByGraphId = (graphId, include = []) => {
  return Graph.findOne({
    where: {graphId},
    include
  })
}

const getOwnedGraphByGraphId = async (graphId, user, include = []) => {
  const graph = await getGraphByGraphId(graphId, include)
  return requireOwnership(graph, user, 'graph')
}

const getOwnedDatasetByAwsId = async (awsId, user) => {
  const dataset = await Dataset.findOne({where: {awsId}})
  return requireOwnership(dataset, user, 'dataset')
}

module.exports = router

router.get('/aws/:awsId', async (req, res, next) => {
  try {
    const user = requireUser(
      req.user,
      'You must be logged in to access a dataset'
    )
    const {awsId} = req.params

    await getOwnedDatasetByAwsId(awsId, user)

    const result = await s3.getObject({Bucket: AWS_BUCKET, Key: awsId}).promise()
    const parsedDataset = JSON.parse(result.Body)
    parsedDataset.dataset.awsId = awsId
    res.json(parsedDataset)
  } catch (err) {
    next(err)
  }
})

router.get('/aws/images/:awsId', async (req, res, next) => {
  try {
    const user = requireUser(
      req.user,
      'You must be logged in to access a dataset'
    )
    const {awsId} = req.params

    await getOwnedGraphByGraphId(awsId, user)

    const result = await s3.getObject({Bucket: AWS_BUCKET, Key: awsId}).promise()
    res.json(JSON.parse(result.Body))
  } catch (err) {
    next(err)
  }
})

router.post('/aws', async (req, res, next) => {
  try {
    requireUser(req.user, 'Please log in to save your data')

    const awsId = crypto
      .randomBytes(8)
      .toString('base64')
      .replace(/\//g, '7')
    const {dataset, columnObj} = req.body
    const stringifiedDataset = JSON.stringify({dataset, columnObj})

    await s3
      .putObject({
        Bucket: AWS_BUCKET,
        Key: awsId,
        Body: stringifiedDataset
      })
      .promise()

    res.status(200).send(awsId)
  } catch (err) {
    next(err)
  }
})

router.get('/:graphId', async (req, res, next) => {
  try {
    const {graphId} = req.params
    const graph = await getGraphByGraphId(graphId, [{model: YAxis}, {model: Dataset}])

    if (!graph || !graph.dataset) {
      throw createHttpError(404, 'graph not found')
    }

    const dataset = await getDatasetFromS3(graph.dataset.awsId)

    if (!dataset) {
      throw createHttpError(404, 'dataset not found')
    }

    res.send({dataset, graph})
  } catch (err) {
    next(err)
  }
})

router.post('/', async (req, res, next) => {
  try {
    const user = requireUser(req.user, 'You need to be a user to save graph data')
    const graphId = crypto
      .randomBytes(8)
      .toString('base64')
      .replace(/\//g, '7')
    const {
      xAxis,
      yAxis,
      title,
      graphType,
      datasetName,
      xAxisLabel,
      yAxisLabel,
      colors,
      description,
      awsId
    } = req.body
    const normalizedYAxes = normalizeYAxes(yAxis)

    const newGraph = await Graph.create({
      userId: user.id,
      graphId,
      xAxis,
      title,
      graphType,
      xAxisLabel,
      yAxisLabel,
      colors,
      description
    })

    const newYAxes = await Promise.all(
      normalizedYAxes.map(name => {
        return YAxis.create({name})
      })
    )

    const [dataset] = await Dataset.findOrCreate({
      where: {
        name: datasetName,
        userId: user.id,
        awsId
      }
    })

    await Promise.all([newGraph.setYAxes(newYAxes), newGraph.setDataset(dataset)])

    res.status(200).send(graphId)
  } catch (err) {
    next(err)
  }
})

router.put('/:graphId', async (req, res, next) => {
  try {
    const user = requireUser(req.user, 'You need to be logged in to edit this graph')
    const {graphId} = req.params
    const {
      xAxis,
      yAxis,
      xAxisLabel,
      yAxisLabel,
      title,
      description,
      graphType,
      colors
    } = req.body
    const graph = await getOwnedGraphByGraphId(graphId, user, [{model: YAxis}])

    await graph.update({
      xAxis,
      xAxisLabel,
      yAxisLabel,
      title,
      description,
      graphType,
      colors
    })

    await Promise.all(graph.yAxes.map(axis => axis.destroy()))

    const createdAxes = await Promise.all(
      normalizeYAxes(yAxis).map(name => YAxis.create({name}))
    )

    await graph.setYAxes(createdAxes)

    res.status(200).send('graph updated')
  } catch (err) {
    next(err)
  }
})
