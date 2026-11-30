import { defineEventHandler } from 'h3'
import { loadSupply } from '../../../../utils/supplies'
import { idParam } from '../../../../utils/validation'

export default defineEventHandler((event) => loadSupply(idParam(event)))
