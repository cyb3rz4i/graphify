const router = require('express').Router()
const {User, Graph, YAxis, Dataset} = require('../db/models')
const {
  requireUser,
  requireOwnership,
  resolveRequestedUserId
} = require('./access')
const {buildUserLibraryResponse} = require('./library')
module.exports = router

router.get('/', async (req, res, next) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'email']
    })
    res.json(users)
  } catch (err) {
    next(err)
  }
})

router.delete('/dataset/:datasetId', async (req, res, next) => {
  try {
    const user = requireUser(req.user, 'You must login to effect datasets')
    const dataset = await Dataset.findById(req.params.datasetId)
    const ownedDataset = requireOwnership(dataset, user, 'dataset')

    await ownedDataset.update({userId: null})
    res.status(200).send(ownedDataset.awsId)
  } catch (err) {
    next(err)
  }
})

router.delete('/graph/:graphId', async (req, res, next) => {
  try {
    const user = requireUser(req.user, 'You must login to effect datasets')
    const graph = await Graph.findById(req.params.graphId)
    const ownedGraph = requireOwnership(graph, user, 'graph')

    await ownedGraph.destroy()
    res.status(200).send('Graph deleted')
  } catch (err) {
    next(err)
  }
})

router.get('/:userId/graphs', async (req, res, next) => {
  try {
    const userId = resolveRequestedUserId(req)
    const graphs = await Graph.findAll({
      where: {userId},
      include: [{model: YAxis}, {model: Dataset}]
    })

    res.json(graphs)
  } catch (err) {
    next(err)
  }
})

router.get('/:userId/datasets', async (req, res, next) => {
  try {
    const userId = resolveRequestedUserId(req)
    const datasets = await Dataset.findAll({
      where: {userId},
      include: [{model: Graph}]
    })

    res.json(datasets)
  } catch (err) {
    next(err)
  }
})

router.get('/:userId/library', async (req, res, next) => {
  try {
    const userId = resolveRequestedUserId(req)
    const user = await User.findById(userId, {
      attributes: ['id', 'email'],
      include: [
        {model: Graph, include: [{model: Dataset}]},
        {model: Dataset, include: [{model: Graph}]}
      ]
    })

    const ownedUser = requireOwnership(user, req.user, 'user')
    res.json(buildUserLibraryResponse(ownedUser))
  } catch (err) {
    next(err)
  }
})
