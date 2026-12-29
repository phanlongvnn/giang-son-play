import {record} from '../../lib-metrics/d1.js'
export const onRequest = context => record(context, 'progress')
