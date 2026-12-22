// Stands between the voice library and the model library, inside the voice's background worker.
// The voice library asks for the size "q8f16". The model library does not know that name and quietly takes its
// default, a file of 325 MB. Here the 86 MB file is asked for by its own name.
// The page hands this file to the worker as an address, so it cannot import other files of ours.
import {
  AutoTokenizer,
  env,
  LogLevel,
  StyleTextToSpeech2Model as Model,
  Tensor,
} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';

export { AutoTokenizer, env, LogLevel, Tensor };
export const StyleTextToSpeech2Model = {
  from_pretrained: (name, options) =>
    Model.from_pretrained(
      name,
      options.dtype === 'q8f16' ? { ...options, dtype: 'fp32', model_file_name: 'model_q8f16' } : options,
    ),
};
